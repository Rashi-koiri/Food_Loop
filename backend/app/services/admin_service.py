"""Admin business logic: real dashboard counts, listing/filtering, and NGO verification."""

from datetime import datetime, timezone
from typing import Optional

from app.core.exceptions import AppException, ConflictException, NotFoundException
from app.repositories.donation_repository import DonationRepository
from app.repositories.match_repository import MatchRepository
from app.repositories.notification_repository import NotificationRepository
from app.repositories.request_repository import RequestRepository
from app.repositories.user_repository import UserRepository
from app.schemas.admin import AdminDashboardResponse, VerifyAction
from app.schemas.auth import UserResponse, UserRole, UserStatus
from app.schemas.donation import (
    DonationResponse,
    DonationStatus,
    FoodCategory,
    FoodType,
    normalize_category,
    normalize_food_type,
)
from app.schemas.match import MatchResponse, MatchStatus
from app.schemas.request import RequestStatus
from app.services.auth_service import to_user_response
from app.services.donation_service import get_effective_status, to_donation_response
from app.services.matching_service import to_match_response
from app.services.request_service import get_effective_request_status


class AdminService:
    """Provides admin-only platform summaries, read views, and NGO verify/reject."""

    def __init__(
        self,
        user_repo: UserRepository,
        donation_repo: DonationRepository,
        request_repo: RequestRepository,
        match_repo: MatchRepository,
        notification_repo: NotificationRepository,
    ) -> None:
        self._user_repo = user_repo
        self._donation_repo = donation_repo
        self._request_repo = request_repo
        self._match_repo = match_repo
        self._notification_repo = notification_repo

    def get_dashboard(self, now: datetime | None = None) -> AdminDashboardResponse:
        """Compute real live counts across all repositories (no mock/sample series)."""
        current_time = now or datetime.now(timezone.utc)

        users = self._user_repo.list_all()
        donations = self._donation_repo.list_all()
        requests = self._request_repo.list_all()
        matches = self._match_repo.list_all()
        notifications = self._notification_repo.list_all()

        total_donors = sum(1 for u in users if u.role == UserRole.DONOR)
        ngos = [u for u in users if u.role == UserRole.NGO]
        total_admins = sum(1 for u in users if u.role == UserRole.ADMIN)
        verified_ngos = sum(1 for u in ngos if u.verified)
        pending_verification_ngos = sum(
            1 for u in ngos if not u.verified and u.status == UserStatus.PENDING_VERIFICATION
        )

        donations_by_status = {status.value: 0 for status in DonationStatus}
        for donation in donations:
            eff_status = get_effective_status(donation, current_time)
            donations_by_status[eff_status.value] += 1

        requests_by_status = {status.value: 0 for status in RequestStatus}
        for req in requests:
            eff_status = get_effective_request_status(req, current_time)
            requests_by_status[eff_status.value] += 1

        matches_by_status = {status.value: 0 for status in MatchStatus}
        for match in matches:
            matches_by_status[match.status.value] += 1

        unread_notifications = sum(1 for n in notifications if not n.is_read)

        return AdminDashboardResponse(
            total_users=len(users),
            total_donors=total_donors,
            total_ngos=len(ngos),
            total_admins=total_admins,
            pending_verification_ngos=pending_verification_ngos,
            verified_ngos=verified_ngos,
            total_donations=len(donations),
            donations_by_status=donations_by_status,
            total_requests=len(requests),
            requests_by_status=requests_by_status,
            total_matches=len(matches),
            matches_by_status=matches_by_status,
            total_notifications=len(notifications),
            unread_notifications=unread_notifications,
        )

    def list_users(
        self,
        *,
        role: Optional[str] = None,
        verified: Optional[bool] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[UserResponse]:
        """List users with optional role, verified, status, and text search filters."""
        role_filter: Optional[UserRole] = None
        if role is not None and role.strip():
            try:
                role_filter = UserRole(role.strip().upper())
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "role", "message": f"Invalid role: '{role}'."}],
                ) from exc

        status_filter: Optional[UserStatus] = None
        if status is not None and status.strip():
            try:
                status_filter = UserStatus(status.strip().upper())
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "status", "message": f"Invalid status: '{status}'."}],
                ) from exc

        search_lower = search.strip().lower() if search and search.strip() else None
        results: list[UserResponse] = []

        for user in self._user_repo.list_all():
            if role_filter is not None and user.role != role_filter:
                continue
            if verified is not None and user.verified != verified:
                continue
            if status_filter is not None and user.status != status_filter:
                continue
            if search_lower is not None:
                haystack = " ".join(
                    [user.name, str(user.email), user.organization_name or ""]
                ).lower()
                if search_lower not in haystack:
                    continue
            results.append(to_user_response(user))

        results.sort(key=lambda u: u.created_at, reverse=True)
        return results

    def verify_user(
        self,
        user_id: str,
        action: VerifyAction = VerifyAction.VERIFY,
    ) -> UserResponse:
        """Verify or reject an NGO account (404 missing, 409 non-NGO)."""
        user = self._user_repo.get_by_id(user_id)
        if user is None:
            raise NotFoundException("User not found.")
        if user.role != UserRole.NGO:
            raise ConflictException(
                message="Only NGO accounts can be verified or rejected.",
                errors=[{"field": "role", "message": f"User role is {user.role.value}."}],
            )

        if action == VerifyAction.VERIFY:
            updates = {"verified": True, "status": UserStatus.ACTIVE}
        else:
            updates = {"verified": False, "status": UserStatus.REJECTED}

        updated = self._user_repo.update(user.id, user.model_copy(update=updates))
        assert updated is not None
        return to_user_response(updated)

    def list_donations(
        self,
        *,
        status: Optional[str] = None,
        category: Optional[str] = None,
        food_type: Optional[str] = None,
        donor_id: Optional[str] = None,
        search: Optional[str] = None,
        now: datetime | None = None,
    ) -> list[DonationResponse]:
        """List all platform donations using effective status and optional filters."""
        current_time = now or datetime.now(timezone.utc)

        status_filter: Optional[DonationStatus] = None
        if status is not None and status.strip():
            try:
                status_filter = DonationStatus(status.strip().upper())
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
        donor_filter = donor_id.strip() if donor_id and donor_id.strip() else None
        results: list[DonationResponse] = []

        for item in self._donation_repo.list_all():
            eff_status = get_effective_status(item, current_time)
            if status_filter is not None and eff_status != status_filter:
                continue
            if category_filter is not None and item.food_category != category_filter:
                continue
            if food_type_filter is not None and item.food_type != food_type_filter:
                continue
            if donor_filter is not None and item.donor_id != donor_filter:
                continue
            if search_lower is not None:
                haystack = " ".join(
                    [item.food_name, item.donor_name, item.area or "", item.pickup_address]
                ).lower()
                if search_lower not in haystack:
                    continue
            results.append(to_donation_response(item, now=current_time))

        results.sort(key=lambda d: d.created_at, reverse=True)
        return results

    def list_matches(
        self,
        *,
        status: Optional[str] = None,
        donation_id: Optional[str] = None,
        ngo_id: Optional[str] = None,
        donor_id: Optional[str] = None,
    ) -> list[MatchResponse]:
        """List all platform matches with optional status and participant filters."""
        status_filter: Optional[MatchStatus] = None
        if status is not None and status.strip():
            try:
                status_filter = MatchStatus(status.strip().upper())
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "status", "message": f"Invalid status: '{status}'."}],
                ) from exc

        donation_filter = donation_id.strip() if donation_id and donation_id.strip() else None
        ngo_filter = ngo_id.strip() if ngo_id and ngo_id.strip() else None
        donor_filter = donor_id.strip() if donor_id and donor_id.strip() else None
        results: list[MatchResponse] = []

        for match in self._match_repo.list_all():
            if status_filter is not None and match.status != status_filter:
                continue
            if donation_filter is not None and match.donation_id != donation_filter:
                continue
            if ngo_filter is not None and match.ngo_id != ngo_filter:
                continue
            if donor_filter is not None and match.donor_id != donor_filter:
                continue
            results.append(to_match_response(match))

        results.sort(key=lambda m: m.created_at, reverse=True)
        return results
