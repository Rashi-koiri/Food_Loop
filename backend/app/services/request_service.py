"""Business rules for NGO food-need requests (Phase 4)."""

from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4

from app.core.config import Settings
from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.repositories.donation_repository import DonationRepository
from app.repositories.match_repository import MatchRepository
from app.repositories.request_repository import RequestRepository
from app.schemas.auth import UserResponse, UserRole
from app.schemas.donation import (
    FoodCategory,
    FoodType,
    normalize_category,
    normalize_food_type,
)
from app.schemas.match import MatchStatus
from app.schemas.request import (
    NgoRequestCreate,
    NgoRequestInDB,
    NgoRequestResponse,
    NgoRequestUpdate,
    RequestStatus,
)
from app.services.notification_service import NotificationService

EDITABLE_REQUEST_FIELDS = (
    "food_category",
    "food_type",
    "quantity_needed",
    "unit",
    "needed_by",
    "notes",
    "latitude",
    "longitude",
)

NON_NULLABLE_REQUEST_FIELDS = {
    "food_category",
    "food_type",
    "quantity_needed",
    "unit",
    "needed_by",
}

NON_CANCELLABLE_REQUEST_STATUSES = {
    RequestStatus.FULFILLED,
    RequestStatus.CANCELLED,
}


def get_effective_request_status(
    req: NgoRequestInDB,
    now: datetime | None = None,
) -> RequestStatus:
    """Return EXPIRED when an OPEN request has passed its needed_by time."""
    current_time = now or datetime.now(timezone.utc)
    if req.status == RequestStatus.OPEN and req.needed_by <= current_time:
        return RequestStatus.EXPIRED
    return req.status


def to_request_response(
    req: NgoRequestInDB,
    now: datetime | None = None,
) -> NgoRequestResponse:
    """Convert an internal request record to its public API response."""
    status = get_effective_request_status(req, now=now)
    return NgoRequestResponse(**req.model_dump(exclude={"status"}), status=status)


class RequestService:
    """Handles creating, listing, filtering, editing, and cancelling NGO requests."""

    def __init__(
        self,
        request_repo: RequestRepository,
        app_settings: Settings,
        match_repo: Optional[MatchRepository] = None,
        donation_repo: Optional[DonationRepository] = None,
        notification_service: Optional[NotificationService] = None,
    ) -> None:
        self._request_repo = request_repo
        self._settings = app_settings
        self._match_repo = match_repo
        self._donation_repo = donation_repo
        self._notification_service = notification_service

    def create_request(
        self,
        ngo: UserResponse,
        payload: NgoRequestCreate,
        now: datetime | None = None,
    ) -> NgoRequestResponse:
        """Create a new OPEN food-need request for the authenticated NGO."""
        if self._settings.require_verified_ngo and not ngo.verified:
            raise ForbiddenException(
                "Your NGO account must be verified by an admin before creating requests."
            )

        current_time = now or datetime.now(timezone.utc)
        if payload.needed_by <= current_time:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "needed_by",
                        "message": "needed_by must be in the future.",
                    }
                ],
            )

        # Location rule: request lat/lng -> fallback to NGO profile lat/lng -> null/null.
        if payload.latitude is not None and payload.longitude is not None:
            latitude, longitude = payload.latitude, payload.longitude
        elif ngo.latitude is not None and ngo.longitude is not None:
            latitude, longitude = ngo.latitude, ngo.longitude
        else:
            latitude, longitude = None, None

        new_request = NgoRequestInDB(
            id=f"req-{uuid4().hex[:10]}",
            ngo_id=ngo.id,
            ngo_name=ngo.organization_name or ngo.name,
            food_category=payload.food_category,
            food_type=payload.food_type,
            quantity_needed=payload.quantity_needed,
            unit=payload.unit,
            needed_by=payload.needed_by,
            notes=payload.notes,
            latitude=latitude,
            longitude=longitude,
            status=RequestStatus.OPEN,
            created_at=current_time,
            updated_at=current_time,
        )
        saved = self._request_repo.create(new_request)
        return to_request_response(saved, now=current_time)

    def list_requests(
        self,
        current_user: UserResponse,
        status: Optional[str] = None,
        category: Optional[str] = None,
        food_type: Optional[str] = None,
        min_quantity: Optional[float] = None,
        needed_within_hours: Optional[float] = None,
        search: Optional[str] = None,
        now: datetime | None = None,
    ) -> list[NgoRequestResponse]:
        """List NGO requests (NGO sees own only, ADMIN sees all)."""
        current_time = now or datetime.now(timezone.utc)

        status_filter: Optional[RequestStatus] = None
        if status is not None and status.strip():
            try:
                status_filter = RequestStatus(status.strip().upper())
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "status", "message": f"Invalid status: '{status}'."}],
                ) from exc

        category_filter: Optional[FoodCategory] = None
        if category is not None and category.strip():
            try:
                category_filter = FoodCategory(str(normalize_category(category)))
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "category", "message": f"Invalid food_category: '{category}'."}],
                ) from exc

        food_type_filter: Optional[FoodType] = None
        if food_type is not None and food_type.strip():
            try:
                food_type_filter = FoodType(str(normalize_food_type(food_type)))
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "food_type", "message": f"Invalid food_type: '{food_type}'."}],
                ) from exc

        search_lower = search.strip().lower() if search and search.strip() else None
        is_admin = current_user.role == UserRole.ADMIN
        results: list[NgoRequestResponse] = []

        for item in self._request_repo.list_all():
            if not is_admin and item.ngo_id != current_user.id:
                continue

            eff_status = get_effective_request_status(item, now=current_time)
            if status_filter is not None and eff_status != status_filter:
                continue
            if category_filter is not None and item.food_category != category_filter:
                continue
            if food_type_filter is not None and item.food_type != food_type_filter:
                continue
            if min_quantity is not None and item.quantity_needed < min_quantity:
                continue
            if needed_within_hours is not None:
                hours_left = (item.needed_by - current_time).total_seconds() / 3600.0
                if eff_status != RequestStatus.OPEN or hours_left <= 0 or hours_left > needed_within_hours:
                    continue
            if search_lower is not None:
                haystack = f"{item.notes or ''} {item.ngo_name}".lower()
                if search_lower not in haystack:
                    continue

            results.append(to_request_response(item, now=current_time))

        results.sort(key=lambda r: r.created_at, reverse=True)
        return results

    def update_request(
        self,
        request_id: str,
        current_user: UserResponse,
        payload: NgoRequestUpdate,
        now: datetime | None = None,
    ) -> NgoRequestResponse:
        """Edit an OPEN request owned by the current NGO."""
        current_time = now or datetime.now(timezone.utc)
        existing = self._request_repo.get_by_id(request_id)
        if existing is None:
            raise NotFoundException("Request not found.")

        if existing.ngo_id != current_user.id:
            raise ForbiddenException("You can only edit your own requests.")

        eff_status = get_effective_request_status(existing, now=current_time)
        if eff_status != RequestStatus.OPEN:
            raise ConflictException(
                message=f"Request cannot be edited when its status is {eff_status.value}.",
                errors=[
                    {
                        "field": "status",
                        "message": "Editing is only allowed while the request status is OPEN.",
                    }
                ],
            )

        fields_set = payload.model_fields_set
        updates: dict[str, Any] = {}
        errors: list[dict[str, str]] = []

        for field_name in EDITABLE_REQUEST_FIELDS:
            if field_name not in fields_set:
                continue
            value = getattr(payload, field_name)
            if field_name in NON_NULLABLE_REQUEST_FIELDS and value is None:
                errors.append({"field": field_name, "message": f"{field_name} cannot be null."})
                continue
            updates[field_name] = value

        if errors:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=errors,
            )

        merged_lat = updates.get("latitude", existing.latitude)
        merged_lng = updates.get("longitude", existing.longitude)
        if (merged_lat is None) != (merged_lng is None):
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "latitude/longitude",
                        "message": "latitude and longitude must be provided together.",
                    }
                ],
            )

        merged_needed_by = updates.get("needed_by", existing.needed_by)
        if merged_needed_by <= current_time:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "needed_by",
                        "message": "needed_by must be in the future.",
                    }
                ],
            )

        updates["updated_at"] = current_time
        updated = existing.model_copy(update=updates)
        saved = self._request_repo.update(request_id, updated)
        if saved is None:
            raise NotFoundException("Request not found.")
        if self._notification_service is not None and self._match_repo is not None:
            notified_donors: set[str] = set()
            for match in self._match_repo.list_all():
                if match.request_id != request_id:
                    continue
                if match.status not in {MatchStatus.PENDING, MatchStatus.ACCEPTED}:
                    continue
                if match.donor_id == current_user.id or match.donor_id in notified_donors:
                    continue
                donation = (
                    self._donation_repo.get_by_id(match.donation_id)
                    if self._donation_repo is not None
                    else None
                )
                food_name = donation.food_name if donation is not None else "your donation"
                self._notification_service.notify_request_cancelled(
                    donor_id=match.donor_id,
                    request_id=request_id,
                    match_id=match.id,
                    donation_id=match.donation_id,
                    food_name=food_name,
                    now=current_time,
                )
                notified_donors.add(match.donor_id)
        return to_request_response(saved, now=current_time)

    def cancel_request(
        self,
        request_id: str,
        current_user: UserResponse,
        now: datetime | None = None,
    ) -> NgoRequestResponse:
        """Cancel a request owned by the current NGO (allowed when OPEN or MATCHED)."""
        current_time = now or datetime.now(timezone.utc)
        existing = self._request_repo.get_by_id(request_id)
        if existing is None:
            raise NotFoundException("Request not found.")

        if existing.ngo_id != current_user.id:
            raise ForbiddenException("You can only cancel your own requests.")

        eff_status = get_effective_request_status(existing, now=current_time)
        if existing.status in NON_CANCELLABLE_REQUEST_STATUSES:
            raise ConflictException(
                message=f"Request cannot be cancelled when its status is {existing.status.value}.",
                errors=[
                    {
                        "field": "status",
                        "message": "Cancelling is blocked when FULFILLED or already CANCELLED.",
                    }
                ],
            )
        if eff_status == RequestStatus.EXPIRED:
            raise ConflictException(
                message="Expired request cannot be cancelled.",
                errors=[{"field": "status", "message": "Request has already expired."}],
            )

        updated = existing.model_copy(
            update={"status": RequestStatus.CANCELLED, "updated_at": current_time}
        )
        saved = self._request_repo.update(request_id, updated)
        if saved is None:
            raise NotFoundException("Request not found.")
        if self._notification_service is not None and self._match_repo is not None:
            notified_donors: set[str] = set()
            for match in self._match_repo.list_all():
                if match.request_id != request_id:
                    continue
                if match.status not in {MatchStatus.PENDING, MatchStatus.ACCEPTED}:
                    continue
                if match.donor_id == current_user.id or match.donor_id in notified_donors:
                    continue
                donation = (
                    self._donation_repo.get_by_id(match.donation_id)
                    if self._donation_repo is not None
                    else None
                )
                food_name = donation.food_name if donation is not None else "your donation"
                self._notification_service.notify_request_cancelled(
                    donor_id=match.donor_id,
                    request_id=request_id,
                    match_id=match.id,
                    donation_id=match.donation_id,
                    food_name=food_name,
                    now=current_time,
                )
                notified_donors.add(match.donor_id)
        return to_request_response(saved, now=current_time)
