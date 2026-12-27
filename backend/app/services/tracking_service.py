"""Donation tracking business rules with a single transitions table (Phase 6)."""

from datetime import datetime, timezone
from threading import RLock
from typing import Optional
from uuid import uuid4

from app.core.exceptions import ConflictException, ForbiddenException, NotFoundException
from app.repositories.donation_repository import DonationRepository
from app.repositories.match_repository import MatchRepository
from app.repositories.request_repository import RequestRepository
from app.repositories.tracking_repository import TrackingRepository
from app.schemas.auth import UserResponse, UserRole
from app.schemas.donation import DonationStatus
from app.schemas.match import MatchInDB, MatchStatus
from app.schemas.request import RequestStatus
from app.schemas.tracking import (
    TrackingHistoryEntry,
    TrackingResponse,
    TrackingStatus,
    TrackingUpdateRequest,
)
from app.services.notification_service import NotificationService

# ==========================================
# SINGLE TRANSITIONS & PERMISSIONS TABLE
# ==========================================
# Maps current_status -> {next_status: allowed roles (scoped to participants or ADMIN)}.
ALLOWED_TRANSITIONS: dict[TrackingStatus, dict[TrackingStatus, set[UserRole]]] = {
    TrackingStatus.ACCEPTED: {
        TrackingStatus.PICKED_UP: {UserRole.NGO, UserRole.ADMIN},
        TrackingStatus.CANCELLED: {UserRole.NGO, UserRole.DONOR, UserRole.ADMIN},
    },
    TrackingStatus.PICKED_UP: {
        TrackingStatus.IN_TRANSIT: {UserRole.NGO, UserRole.ADMIN},
    },
    TrackingStatus.IN_TRANSIT: {
        TrackingStatus.DELIVERED: {UserRole.NGO, UserRole.ADMIN},
    },
    TrackingStatus.DELIVERED: {
        TrackingStatus.COMPLETED: {UserRole.NGO, UserRole.DONOR, UserRole.ADMIN},
    },
    TrackingStatus.COMPLETED: {},
    TrackingStatus.CANCELLED: {},
}

NON_TRACKABLE_MATCH_STATUSES = {
    MatchStatus.PENDING,
    MatchStatus.REJECTED,
    MatchStatus.EXPIRED,
}

_DEFAULT_TRACKING_LOCK = RLock()


class TrackingService:
    """Manages delivery status transitions and chronological tracking history."""

    def __init__(
        self,
        tracking_repo: TrackingRepository,
        match_repo: MatchRepository,
        donation_repo: DonationRepository,
        request_repo: RequestRepository,
        lock: Optional[RLock] = None,
        notification_service: Optional[NotificationService] = None,
    ) -> None:
        self._tracking_repo = tracking_repo
        self._match_repo = match_repo
        self._donation_repo = donation_repo
        self._request_repo = request_repo
        self._lock = lock if lock is not None else _DEFAULT_TRACKING_LOCK
        self._notification_service = notification_service

    def _append_entry(
        self,
        match_id: str,
        from_status: Optional[TrackingStatus],
        to_status: TrackingStatus,
        actor: UserResponse,
        note: Optional[str],
        now: datetime,
    ) -> TrackingHistoryEntry:
        entry = TrackingHistoryEntry(
            id=f"trk-{uuid4().hex[:10]}",
            match_id=match_id,
            from_status=from_status,
            to_status=to_status,
            changed_by_id=actor.id,
            changed_by_role=actor.role,
            changed_by_name=actor.organization_name or actor.name,
            note=note,
            timestamp=now,
        )
        return self._tracking_repo.create(entry)

    def record_initial_accepted(
        self,
        match: MatchInDB,
        actor: UserResponse,
        note: str = "Match accepted",
        now: datetime | None = None,
    ) -> None:
        """Record the initial ACCEPTED history entry when a match is accepted/claimed."""
        current_time = now or datetime.now(timezone.utc)
        with self._lock:
            if self._tracking_repo.list_by_match(match.id):
                return
            self._append_entry(
                match_id=match.id,
                from_status=None,
                to_status=TrackingStatus.ACCEPTED,
                actor=actor,
                note=note,
                now=current_time,
            )

    def _check_participant(self, match: MatchInDB, current_user: UserResponse) -> None:
        if current_user.role == UserRole.ADMIN:
            return
        if current_user.id not in {match.ngo_id, match.donor_id}:
            raise ForbiddenException("You do not have permission to access this match tracking.")

    def _ensure_trackable(self, match: MatchInDB) -> None:
        if match.status in NON_TRACKABLE_MATCH_STATUSES:
            raise ConflictException(
                message=f"Tracking is not available for a {match.status.value} match.",
                errors=[{"field": "match_id", "message": "Only ACCEPTED or CANCELLED matches are trackable."}],
            )

    def _current_status(self, match: MatchInDB, history: list[TrackingHistoryEntry]) -> TrackingStatus:
        if history:
            return history[-1].to_status
        if match.status == MatchStatus.CANCELLED:
            return TrackingStatus.CANCELLED
        return TrackingStatus.ACCEPTED

    def _build_response(
        self,
        match: MatchInDB,
        donation_status: DonationStatus,
        history: list[TrackingHistoryEntry],
    ) -> TrackingResponse:
        current_status = self._current_status(match, history)
        return TrackingResponse(
            match_id=match.id,
            donation_id=match.donation_id,
            request_id=match.request_id,
            current_status=current_status,
            donation_status=donation_status,
            allowed_next_statuses=list(ALLOWED_TRANSITIONS[current_status].keys()),
            history=history,
        )

    def get_tracking(self, match_id: str, current_user: UserResponse) -> TrackingResponse:
        """Return current delivery status, donation status, allowed next steps, and history."""
        match = self._match_repo.get_by_id(match_id)
        if match is None:
            raise NotFoundException("Match not found.")
        self._check_participant(match, current_user)
        self._ensure_trackable(match)

        donation = self._donation_repo.get_by_id(match.donation_id)
        if donation is None:
            raise NotFoundException("Donation not found.")
        history = self._tracking_repo.list_by_match(match.id)
        return self._build_response(match, donation.status, history)

    def update_status(
        self,
        match_id: str,
        current_user: UserResponse,
        payload: TrackingUpdateRequest,
        now: datetime | None = None,
    ) -> TrackingResponse:
        """Advance tracking status following ALLOWED_TRANSITIONS and role rules."""
        current_time = now or datetime.now(timezone.utc)

        with self._lock:
            match = self._match_repo.get_by_id(match_id)
            if match is None:
                raise NotFoundException("Match not found.")
            self._check_participant(match, current_user)
            self._ensure_trackable(match)

            donation = self._donation_repo.get_by_id(match.donation_id)
            if donation is None:
                raise NotFoundException("Donation not found.")

            history = self._tracking_repo.list_by_match(match.id)
            current_status = self._current_status(match, history)
            target_status = payload.status

            allowed_next = ALLOWED_TRANSITIONS[current_status]
            if target_status not in allowed_next:
                raise ConflictException(
                    message=f"Invalid status transition from {current_status.value} to {target_status.value}.",
                    errors=[
                        {
                            "field": "status",
                            "message": (
                                f"Allowed next statuses from {current_status.value}: "
                                f"{[s.value for s in allowed_next.keys()] or 'none (terminal state)'}."
                            ),
                        }
                    ],
                )

            allowed_roles = allowed_next[target_status]
            if current_user.role not in allowed_roles:
                raise ForbiddenException(
                    f"Role {current_user.role.value} is not allowed to change status from "
                    f"{current_status.value} to {target_status.value}."
                )

            if target_status == TrackingStatus.CANCELLED:
                # Match always becomes CANCELLED and any linked MATCHED request returns to OPEN.
                match = self._match_repo.update(
                    match.id,
                    match.model_copy(update={"status": MatchStatus.CANCELLED, "updated_at": current_time}),
                ) or match
                if match.request_id is not None:
                    req = self._request_repo.get_by_id(match.request_id)
                    if req is not None and req.status == RequestStatus.MATCHED:
                        self._request_repo.update(
                            req.id,
                            req.model_copy(update={"status": RequestStatus.OPEN, "updated_at": current_time}),
                        )

                # NGO cancel frees the donation back to LISTED; Donor/Admin cancel ends it as CANCELLED.
                next_donation_status = (
                    DonationStatus.LISTED
                    if current_user.role == UserRole.NGO
                    else DonationStatus.CANCELLED
                )
                donation = self._donation_repo.update(
                    donation.id,
                    donation.model_copy(update={"status": next_donation_status, "updated_at": current_time}),
                ) or donation
            else:
                # match.status stays ACCEPTED; donation.status advances with tracking.
                next_donation_status = DonationStatus(target_status.value)
                donation = self._donation_repo.update(
                    donation.id,
                    donation.model_copy(update={"status": next_donation_status, "updated_at": current_time}),
                ) or donation

                if target_status == TrackingStatus.COMPLETED and match.request_id is not None:
                    req = self._request_repo.get_by_id(match.request_id)
                    if req is not None and req.status != RequestStatus.CANCELLED:
                        self._request_repo.update(
                            req.id,
                            req.model_copy(update={"status": RequestStatus.FULFILLED, "updated_at": current_time}),
                        )

            self._append_entry(
                match_id=match.id,
                from_status=current_status,
                to_status=target_status,
                actor=current_user,
                note=payload.note,
                now=current_time,
            )
            if self._notification_service is not None:
                self._notification_service.notify_status_changed(
                    match=match,
                    actor_role=current_user.role,
                    to_status=target_status,
                    food_name=donation.food_name,
                    now=current_time,
                )
            updated_history = self._tracking_repo.list_by_match(match.id)
            return self._build_response(match, donation.status, updated_history)

    def cancel_accepted_match_by_donor(
        self,
        donation_id: str,
        donor: UserResponse,
        now: datetime | None = None,
    ) -> None:
        """Sync match, request, and tracking history when a donor cancels an ACCEPTED donation."""
        current_time = now or datetime.now(timezone.utc)
        with self._lock:
            for match in self._match_repo.list_by_donation(donation_id):
                if match.status != MatchStatus.ACCEPTED:
                    continue
                history = self._tracking_repo.list_by_match(match.id)
                from_status = self._current_status(match, history)

                self._match_repo.update(
                    match.id,
                    match.model_copy(update={"status": MatchStatus.CANCELLED, "updated_at": current_time}),
                )
                if match.request_id is not None:
                    req = self._request_repo.get_by_id(match.request_id)
                    if req is not None and req.status == RequestStatus.MATCHED:
                        self._request_repo.update(
                            req.id,
                            req.model_copy(update={"status": RequestStatus.OPEN, "updated_at": current_time}),
                        )
                self._append_entry(
                    match_id=match.id,
                    from_status=from_status,
                    to_status=TrackingStatus.CANCELLED,
                    actor=donor,
                    note="Cancelled by donor",
                    now=current_time,
                )
                if self._notification_service is not None:
                    donation = self._donation_repo.get_by_id(donation_id)
                    food_name = donation.food_name if donation is not None else "a donation"
                    self._notification_service.notify_donation_cancelled(
                        ngo_id=match.ngo_id,
                        donation_id=donation_id,
                        match_id=match.id,
                        request_id=match.request_id,
                        food_name=food_name,
                        now=current_time,
                    )
