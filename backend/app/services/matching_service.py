"""Rule-based matching service combining rule_score with PredictionService urgency.

Note: The rule-based scoring logic in this file is deterministic and transparent
(NOT AI or ML). ML urgency is strictly fetched through the PredictionService
interface; this module never imports ml/ or loads any model file directly.
"""

import logging
import re
from datetime import datetime, timezone
from threading import RLock
from typing import Optional
from uuid import uuid4

from app.core.config import Settings
from app.core.exceptions import ConflictException, ForbiddenException, NotFoundException
from app.repositories.donation_repository import DonationRepository
from app.repositories.match_repository import MatchRepository
from app.repositories.request_repository import RequestRepository
from app.schemas.auth import UserResponse, UserRole
from app.schemas.donation import DonationInDB, DonationStatus, FoodCategory, IST_TIMEZONE
from app.schemas.match import MatchInDB, MatchResponse, MatchStatus
from app.schemas.request import NgoRequestInDB, RequestStatus
from app.services.donation_service import get_effective_status, haversine_distance_km
from app.services.notification_service import NotificationService
from app.services.prediction_service import PredictionService
from app.services.request_service import get_effective_request_status
from app.services.tracking_service import TrackingService

logger = logging.getLogger(__name__)

# ==========================================
# RULE-BASED SCORING WEIGHTS (sum = 100.0)
# ==========================================
WEIGHT_CATEGORY = 25.0
WEIGHT_FOOD_TYPE = 20.0
WEIGHT_QUANTITY = 20.0
WEIGHT_DISTANCE = 15.0
WEIGHT_DEADLINE = 10.0
WEIGHT_REQUIREMENTS = 10.0

# ==========================================
# COMBINED RANKING WEIGHTS
# ==========================================
FINAL_RULE_WEIGHT = 0.75
FINAL_ML_WEIGHT = 0.25

ML_URGENCY_POINTS: dict[str, float] = {
    "high": 100.0,
    "medium": 60.0,
    "low": 20.0,
}

# Stopwords ignored during keyword overlap matching for NGO notes.
_STOPWORDS = {
    "the", "and", "for", "with", "from", "that", "this", "need", "needed",
    "meal", "meals", "food", "please", "want", "looking", "very", "have",
    "our", "are", "was", "will", "can", "into", "about", "some", "any",
}

# Shared fallback lock protecting concurrent accept/claim operations across requests.
_DEFAULT_ACCEPT_LOCK = RLock()


def _extract_keywords(text: str) -> set[str]:
    tokens = re.findall(r"[a-zA-Z0-9]+", text.lower())
    return {tok for tok in tokens if len(tok) >= 3 and tok not in _STOPWORDS}


def to_match_response(match: MatchInDB) -> MatchResponse:
    """Convert an internal MatchInDB record to its public API response."""
    return MatchResponse(**match.model_dump())


class MatchingService:
    """Coordinates rule-based matching, ML urgency blending, accept, reject, and claim."""

    def __init__(
        self,
        match_repo: MatchRepository,
        donation_repo: DonationRepository,
        request_repo: RequestRepository,
        prediction_service: PredictionService,
        app_settings: Settings,
        accept_lock: Optional[RLock] = None,
        tracking_service: Optional[TrackingService] = None,
        notification_service: Optional[NotificationService] = None,
    ) -> None:
        self._match_repo = match_repo
        self._donation_repo = donation_repo
        self._request_repo = request_repo
        self._prediction_service = prediction_service
        self._settings = app_settings
        self._accept_lock = accept_lock if accept_lock is not None else _DEFAULT_ACCEPT_LOCK
        self._tracking_service = tracking_service
        self._notification_service = notification_service

    def _evaluate_ml_urgency(
        self,
        donation: DonationInDB,
        distance_km: Optional[float],
        rule_score: float,
        now: datetime,
    ) -> tuple[Optional[str], Optional[float], Optional[dict[str, float]], bool, float, str]:
        """Call PredictionService for ML urgency with strict null fallback."""
        if distance_km is None:
            return (
                None,
                None,
                None,
                False,
                round(rule_score, 2),
                "ML urgency skipped (missing distance_km); ranked by rule_score only.",
            )

        hours_until_expiry = max(0.0, (donation.pickup_deadline - now).total_seconds() / 3600.0)
        pickup_hour = donation.pickup_deadline.astimezone(IST_TIMEZONE).hour

        try:
            result = self._prediction_service.predict_urgency(
                food_category=donation.food_category.value.lower(),
                quantity=float(donation.quantity),
                hours_until_expiry=round(hours_until_expiry, 2),
                distance_km=float(distance_km),
                pickup_hour=pickup_hour,
            )
            urgency_raw = result.get("urgency")
            if not isinstance(urgency_raw, str):
                raise ValueError("PredictionService result missing string 'urgency'.")
            urgency = urgency_raw.strip().lower()
            if urgency not in ML_URGENCY_POINTS:
                raise ValueError(f"Unsupported ML urgency label: '{urgency}'.")

            raw_probs = result.get("probabilities")
            probabilities: Optional[dict[str, float]] = None
            if isinstance(raw_probs, dict):
                probabilities = {str(k).lower(): round(float(v), 4) for k, v in raw_probs.items()}

            raw_prob = result.get("probability")
            probability: Optional[float]
            if raw_prob is not None:
                probability = round(float(raw_prob), 4)
            elif probabilities and urgency in probabilities:
                probability = probabilities[urgency]
            else:
                probability = None

            ml_points = ML_URGENCY_POINTS[urgency]
            final_score = round(FINAL_RULE_WEIGHT * rule_score + FINAL_ML_WEIGHT * ml_points, 2)
            reason = (
                f"ML-predicted urgency: {urgency} ({round(probability * 100)}% confidence)"
                if probability is not None
                else f"ML-predicted urgency: {urgency}"
            )
            return urgency, probability, probabilities, True, final_score, reason

        except Exception as exc:
            logger.info("ML urgency unavailable, falling back to rule_score only: %s", exc)
            return (
                None,
                None,
                None,
                False,
                round(rule_score, 2),
                "ML urgency unavailable (not available yet); ranked by rule_score only.",
            )

    def _score_pair(
        self,
        donation: DonationInDB,
        req: NgoRequestInDB,
        now: datetime,
    ) -> dict[str, object]:
        """Compute deterministic rule_score, optional ML urgency, final_score, and reasons."""
        reasons: list[str] = []
        rule_score = 0.0

        # 1. Category match
        if donation.food_category == req.food_category:
            rule_score += WEIGHT_CATEGORY
            reasons.append(
                f"Rule-based: Category match ({donation.food_category.value}) (+{WEIGHT_CATEGORY:.1f})"
            )
        elif donation.food_category == FoodCategory.OTHER or req.food_category == FoodCategory.OTHER:
            pts = 10.0
            rule_score += pts
            reasons.append(f"Rule-based: Partial category match (OTHER) (+{pts:.1f})")
        else:
            reasons.append(
                f"Rule-based: Category mismatch ({donation.food_category.value} vs {req.food_category.value}) (+0.0)"
            )

        # 2. Food type match (VEG / NON_VEG)
        if donation.food_type == req.food_type:
            rule_score += WEIGHT_FOOD_TYPE
            reasons.append(
                f"Rule-based: Food type match ({donation.food_type.value}) (+{WEIGHT_FOOD_TYPE:.1f})"
            )
        else:
            reasons.append(
                f"Rule-based: Food type mismatch ({donation.food_type.value} vs {req.food_type.value}) (+0.0)"
            )

        # 3. Quantity fit
        if donation.unit == req.unit:
            high = max(donation.quantity, req.quantity_needed)
            low = min(donation.quantity, req.quantity_needed)
            pts = round(WEIGHT_QUANTITY * (low / high), 2) if high > 0 else 0.0
            rule_score += pts
            reasons.append(
                f"Rule-based: Quantity fit ({donation.quantity:g} vs {req.quantity_needed:g} {donation.unit.value}) (+{pts:.1f})"
            )
        else:
            pts = round(WEIGHT_QUANTITY * 0.5, 2)
            rule_score += pts
            reasons.append(
                f"Rule-based: Different units ({donation.unit.value} vs {req.unit.value}); neutral score (+{pts:.1f})"
            )

        # 4. Distance (Haversine)
        distance_km: Optional[float] = None
        if req.latitude is not None and req.longitude is not None:
            distance_km = haversine_distance_km(
                donation.latitude, donation.longitude, req.latitude, req.longitude
            )
            if distance_km <= 2:
                pts = WEIGHT_DISTANCE
            elif distance_km <= 5:
                pts = 12.0
            elif distance_km <= 10:
                pts = 8.0
            elif distance_km <= 20:
                pts = 4.0
            else:
                pts = 0.0
            rule_score += pts
            reasons.append(f"Rule-based: Distance {distance_km} km (+{pts:.1f})")
        else:
            pts = round(WEIGHT_DISTANCE / 2.0, 2)
            rule_score += pts
            reasons.append(
                f"Rule-based: Distance unavailable (no NGO coordinates); neutral score applied (+{pts:.1f})"
            )

        # 5. Pickup deadline vs NGO needed_by
        diff_hours = (donation.pickup_deadline - req.needed_by).total_seconds() / 3600.0
        if diff_hours <= 0:
            rule_score += WEIGHT_DEADLINE
            reasons.append(
                f"Rule-based: Pickup deadline meets NGO needed_by time (+{WEIGHT_DEADLINE:.1f})"
            )
        elif diff_hours <= 2:
            pts = round(WEIGHT_DEADLINE * 0.5, 2)
            rule_score += pts
            reasons.append(
                f"Rule-based: Pickup deadline within 2h after needed_by (+{pts:.1f})"
            )
        else:
            reasons.append("Rule-based: Pickup deadline is later than NGO needed_by (+0.0)")

        # 6. NGO requirements (simple keyword overlap with donation text)
        if not req.notes:
            pts = round(WEIGHT_REQUIREMENTS * 0.5, 2)
            rule_score += pts
            reasons.append(f"Rule-based: No special NGO notes; neutral score (+{pts:.1f})")
        else:
            note_words = _extract_keywords(req.notes)
            donation_text = " ".join(
                [
                    donation.food_name,
                    donation.description,
                    donation.storage_conditions or "",
                    donation.allergens or "",
                    donation.special_instructions or "",
                ]
            )
            donation_words = _extract_keywords(donation_text)
            if not note_words:
                pts = round(WEIGHT_REQUIREMENTS * 0.5, 2)
                rule_score += pts
                reasons.append(f"Rule-based: General NGO notes; neutral score (+{pts:.1f})")
            else:
                overlap = len(note_words & donation_words) / len(note_words)
                pts = round(WEIGHT_REQUIREMENTS * overlap, 2)
                rule_score += pts
                reasons.append(
                    f"Rule-based: NGO notes match {round(overlap * 100)}% of keywords (+{pts:.1f})"
                )

        rule_score = round(min(100.0, rule_score), 2)
        (
            ml_urgency,
            ml_probability,
            ml_probabilities,
            ml_available,
            final_score,
            ml_reason,
        ) = self._evaluate_ml_urgency(donation, distance_km, rule_score, now)
        reasons.append(ml_reason)

        return {
            "rule_score": rule_score,
            "ml_urgency": ml_urgency,
            "ml_probability": ml_probability,
            "ml_probabilities": ml_probabilities,
            "ml_available": ml_available,
            "final_score": final_score,
            "reasons": reasons,
            "distance_km": distance_km,
        }

    def get_recommended(
        self,
        current_user: UserResponse,
        now: datetime | None = None,
    ) -> list[MatchResponse]:
        """Score eligible active donation/request pairs and upsert PENDING match records.

        Donations STAY LISTED while matches are PENDING (confirmed Phase 5 rule).
        Repeated calls UPDATE the existing PENDING match for the same pair — never duplicate.
        """
        current_time = now or datetime.now(timezone.utc)

        active_donations = [
            d
            for d in self._donation_repo.list_all()
            if get_effective_status(d, current_time) == DonationStatus.LISTED
        ]
        active_requests = [
            r
            for r in self._request_repo.list_all()
            if get_effective_request_status(r, current_time) == RequestStatus.OPEN
        ]

        if current_user.role == UserRole.NGO:
            pairs = [
                (d, r)
                for r in active_requests
                if r.ngo_id == current_user.id
                for d in active_donations
            ]
        elif current_user.role == UserRole.DONOR:
            pairs = [
                (d, r)
                for d in active_donations
                if d.donor_id == current_user.id
                for r in active_requests
            ]
        else:
            raise ForbiddenException("Only NGO and DONOR accounts can request recommendations.")

        results: list[MatchResponse] = []
        with self._accept_lock:
            for donation, req in pairs:
                existing = self._match_repo.find_by_pair(donation.id, req.id)
                if existing is not None and existing.status != MatchStatus.PENDING:
                    # Do not overwrite already ACCEPTED/REJECTED/CANCELLED/EXPIRED records.
                    continue

                scored = self._score_pair(donation, req, current_time)
                if existing is not None:
                    updated = existing.model_copy(update={**scored, "updated_at": current_time})
                    saved = self._match_repo.update(existing.id, updated)
                    if saved is not None:
                        results.append(to_match_response(saved))
                else:
                    match = MatchInDB(
                        id=f"mat-{uuid4().hex[:10]}",
                        donation_id=donation.id,
                        request_id=req.id,
                        ngo_id=req.ngo_id,
                        donor_id=donation.donor_id,
                        status=MatchStatus.PENDING,
                        created_at=current_time,
                        updated_at=current_time,
                        **scored,  # type: ignore[arg-type]
                    )
                    saved = self._match_repo.create(match)
                    if self._notification_service is not None:
                        self._notification_service.notify_match_found(
                            ngo_id=req.ngo_id,
                            donation_id=donation.id,
                            match_id=saved.id,
                            request_id=req.id,
                            food_name=donation.food_name,
                            now=current_time,
                        )
                    results.append(to_match_response(saved))

        results.sort(
            key=lambda m: (
                -m.final_score,
                -m.rule_score,
                m.distance_km if m.distance_km is not None else float("inf"),
            )
        )
        return results

    def _check_verified_ngo(self, ngo: UserResponse) -> None:
        if self._settings.require_verified_ngo and not ngo.verified:
            raise ForbiddenException(
                "Your NGO account must be verified by an admin before accepting donations."
            )

    def _reject_competing_matches(
        self,
        donation_id: str,
        accepted_match_id: str,
        food_name: str,
        now: datetime,
    ) -> None:
        for other in self._match_repo.list_by_donation(donation_id):
            if other.id != accepted_match_id and other.status == MatchStatus.PENDING:
                updated_reasons = [*other.reasons, "Donation was accepted by another NGO."]
                self._match_repo.update(
                    other.id,
                    other.model_copy(
                        update={
                            "status": MatchStatus.REJECTED,
                            "reasons": updated_reasons,
                            "updated_at": now,
                        }
                    ),
                )
                if self._notification_service is not None:
                    self._notification_service.notify_match_rejected(
                        recipient_id=other.ngo_id,
                        donation_id=donation_id,
                        match_id=other.id,
                        request_id=other.request_id,
                        food_name=food_name,
                        auto_rejected=True,
                        now=now,
                    )

    def accept_match(
        self,
        match_id: str,
        current_user: UserResponse,
        now: datetime | None = None,
    ) -> MatchResponse:
        """Accept a PENDING match atomically (NGO owner only)."""
        self._check_verified_ngo(current_user)
        current_time = now or datetime.now(timezone.utc)

        with self._accept_lock:
            match = self._match_repo.get_by_id(match_id)
            if match is None:
                raise NotFoundException("Match not found.")
            if match.ngo_id != current_user.id:
                raise ForbiddenException("You can only accept your own matches.")
            if match.status != MatchStatus.PENDING:
                raise ConflictException(
                    message=f"Match cannot be accepted when its status is {match.status.value}.",
                    errors=[{"field": "status", "message": "Only PENDING matches can be accepted."}],
                )

            donation = self._donation_repo.get_by_id(match.donation_id)
            if donation is None:
                raise NotFoundException("Donation not found.")
            eff_donation_status = get_effective_status(donation, current_time)
            if eff_donation_status == DonationStatus.EXPIRED:
                self._match_repo.update(
                    match.id,
                    match.model_copy(
                        update={"status": MatchStatus.EXPIRED, "updated_at": current_time}
                    ),
                )
                raise ConflictException(
                    message="Donation has expired and cannot be accepted.",
                    errors=[{"field": "donation_id", "message": "Donation pickup deadline has passed."}],
                )
            if eff_donation_status != DonationStatus.LISTED:
                raise ConflictException(
                    message="Donation is no longer available.",
                    errors=[
                        {
                            "field": "donation_id",
                            "message": f"Donation status is {eff_donation_status.value}.",
                        }
                    ],
                )

            if match.request_id is not None:
                req = self._request_repo.get_by_id(match.request_id)
                if req is not None:
                    eff_req_status = get_effective_request_status(req, current_time)
                    if eff_req_status == RequestStatus.OPEN:
                        self._request_repo.update(
                            req.id,
                            req.model_copy(
                                update={"status": RequestStatus.MATCHED, "updated_at": current_time}
                            ),
                        )

            self._donation_repo.update(
                donation.id,
                donation.model_copy(
                    update={"status": DonationStatus.ACCEPTED, "updated_at": current_time}
                ),
            )
            accepted = self._match_repo.update(
                match.id,
                match.model_copy(
                    update={"status": MatchStatus.ACCEPTED, "updated_at": current_time}
                ),
            )
            self._reject_competing_matches(donation.id, match.id, donation.food_name, current_time)
            assert accepted is not None
            if self._tracking_service is not None:
                self._tracking_service.record_initial_accepted(
                    accepted, current_user, note="Match accepted", now=current_time
                )
            if self._notification_service is not None:
                self._notification_service.notify_match_accepted(
                    donor_id=donation.donor_id,
                    donation_id=donation.id,
                    match_id=accepted.id,
                    request_id=accepted.request_id,
                    food_name=donation.food_name,
                    direct_claim=False,
                    now=current_time,
                )
            return to_match_response(accepted)

    def claim_donation(
        self,
        donation_id: str,
        current_user: UserResponse,
        now: datetime | None = None,
    ) -> MatchResponse:
        """Directly claim a LISTED donation without a Phase 4 request (request_id=None)."""
        self._check_verified_ngo(current_user)
        current_time = now or datetime.now(timezone.utc)

        with self._accept_lock:
            donation = self._donation_repo.get_by_id(donation_id)
            if donation is None:
                raise NotFoundException("Donation not found.")

            eff_donation_status = get_effective_status(donation, current_time)
            if eff_donation_status == DonationStatus.EXPIRED:
                raise ConflictException(
                    message="Donation has expired and cannot be claimed.",
                    errors=[{"field": "donation_id", "message": "Donation pickup deadline has passed."}],
                )
            if eff_donation_status != DonationStatus.LISTED:
                raise ConflictException(
                    message="Donation is no longer available.",
                    errors=[
                        {
                            "field": "donation_id",
                            "message": f"Donation status is {eff_donation_status.value}.",
                        }
                    ],
                )

            distance_km: Optional[float] = None
            reasons = ["Rule-based: Direct claim by NGO (no linked request)"]
            if current_user.latitude is not None and current_user.longitude is not None:
                distance_km = haversine_distance_km(
                    donation.latitude,
                    donation.longitude,
                    current_user.latitude,
                    current_user.longitude,
                )
                reasons.append(f"Rule-based: Distance {distance_km} km")
            else:
                reasons.append("Rule-based: Distance unavailable (no NGO coordinates)")

            rule_score = 100.0
            (
                ml_urgency,
                ml_probability,
                ml_probabilities,
                ml_available,
                final_score,
                ml_reason,
            ) = self._evaluate_ml_urgency(donation, distance_km, rule_score, current_time)
            reasons.append(ml_reason)

            match = MatchInDB(
                id=f"mat-{uuid4().hex[:10]}",
                donation_id=donation.id,
                request_id=None,
                ngo_id=current_user.id,
                donor_id=donation.donor_id,
                rule_score=rule_score,
                ml_urgency=ml_urgency,
                ml_probability=ml_probability,
                ml_probabilities=ml_probabilities,
                ml_available=ml_available,
                final_score=final_score,
                reasons=reasons,
                distance_km=distance_km,
                status=MatchStatus.ACCEPTED,
                created_at=current_time,
                updated_at=current_time,
            )
            saved = self._match_repo.create(match)
            self._donation_repo.update(
                donation.id,
                donation.model_copy(
                    update={"status": DonationStatus.ACCEPTED, "updated_at": current_time}
                ),
            )
            self._reject_competing_matches(donation.id, saved.id, donation.food_name, current_time)
            if self._tracking_service is not None:
                self._tracking_service.record_initial_accepted(
                    saved, current_user, note="Direct claim accepted", now=current_time
                )
            if self._notification_service is not None:
                self._notification_service.notify_match_accepted(
                    donor_id=donation.donor_id,
                    donation_id=donation.id,
                    match_id=saved.id,
                    request_id=None,
                    food_name=donation.food_name,
                    direct_claim=True,
                    now=current_time,
                )
            return to_match_response(saved)

    def reject_match(
        self,
        match_id: str,
        current_user: UserResponse,
        now: datetime | None = None,
    ) -> MatchResponse:
        """Reject a PENDING match (NGO owner only). Donation stays LISTED."""
        current_time = now or datetime.now(timezone.utc)

        with self._accept_lock:
            match = self._match_repo.get_by_id(match_id)
            if match is None:
                raise NotFoundException("Match not found.")
            if match.ngo_id != current_user.id:
                raise ForbiddenException("You can only reject your own matches.")
            if match.status != MatchStatus.PENDING:
                raise ConflictException(
                    message=f"Match cannot be rejected when its status is {match.status.value}.",
                    errors=[{"field": "status", "message": "Only PENDING matches can be rejected."}],
                )

            rejected = self._match_repo.update(
                match.id,
                match.model_copy(
                    update={"status": MatchStatus.REJECTED, "updated_at": current_time}
                ),
            )
            # Linked request returns to OPEN if it was MATCHED; donation stays LISTED.
            if match.request_id is not None:
                req = self._request_repo.get_by_id(match.request_id)
                if req is not None and req.status == RequestStatus.MATCHED:
                    self._request_repo.update(
                        req.id,
                        req.model_copy(
                            update={"status": RequestStatus.OPEN, "updated_at": current_time}
                        ),
                    )
            assert rejected is not None
            if self._notification_service is not None:
                donation = self._donation_repo.get_by_id(match.donation_id)
                food_name = donation.food_name if donation is not None else "your donation"
                self._notification_service.notify_match_rejected(
                    recipient_id=match.donor_id,
                    donation_id=match.donation_id,
                    match_id=match.id,
                    request_id=match.request_id,
                    food_name=food_name,
                    auto_rejected=False,
                    now=current_time,
                )
            return to_match_response(rejected)
