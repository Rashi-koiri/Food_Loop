"""Notification service: creates event alerts, computes DEADLINE_NEAR on fetch, manages read state.

Privacy rule: notification messages must never contain secrets, passwords,
or other users' private contact details (phone numbers or email addresses).
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from app.core.exceptions import ForbiddenException, NotFoundException
from app.repositories.donation_repository import DonationRepository
from app.repositories.match_repository import MatchRepository
from app.repositories.notification_repository import NotificationRepository
from app.schemas.auth import UserResponse, UserRole
from app.schemas.donation import DonationStatus
from app.schemas.match import MatchInDB, MatchStatus
from app.schemas.notification import (
    NotificationInDB,
    NotificationListResponse,
    NotificationResponse,
    NotificationType,
)
from app.schemas.tracking import TrackingStatus

# Compute DEADLINE_NEAR alerts when notifications are fetched within this window (no scheduler).
DEADLINE_NEAR_HOURS = 3


def to_notification_response(item: NotificationInDB) -> NotificationResponse:
    """Convert an internal notification to its public API shape (excludes dedupe_key)."""
    return NotificationResponse(**item.model_dump(exclude={"dedupe_key"}))


class NotificationService:
    """Creates, deduplicates, lists, and marks notifications as read."""

    def __init__(
        self,
        notification_repo: NotificationRepository,
        donation_repo: Optional[DonationRepository] = None,
        match_repo: Optional[MatchRepository] = None,
    ) -> None:
        self._notification_repo = notification_repo
        self._donation_repo = donation_repo
        self._match_repo = match_repo

    def create_notification(
        self,
        *,
        user_id: str,
        notification_type: NotificationType,
        title: str,
        message: str,
        donation_id: Optional[str] = None,
        match_id: Optional[str] = None,
        request_id: Optional[str] = None,
        dedupe_key: Optional[str] = None,
        now: datetime | None = None,
    ) -> Optional[NotificationInDB]:
        """Store a notification unless an identical internal dedupe_key already exists."""
        if dedupe_key is not None and self._notification_repo.exists_by_dedupe_key(dedupe_key):
            return None

        current_time = now or datetime.now(timezone.utc)
        record = NotificationInDB(
            id=f"ntf-{uuid4().hex[:10]}",
            user_id=user_id,
            type=notification_type,
            title=title,
            message=message,
            donation_id=donation_id,
            match_id=match_id,
            request_id=request_id,
            is_read=False,
            dedupe_key=dedupe_key,
            created_at=current_time,
        )
        return self._notification_repo.create(record)

    def check_deadline_near_for_user(
        self,
        user: UserResponse,
        now: datetime | None = None,
    ) -> None:
        """Create deduplicated DEADLINE_NEAR alerts for active donations expiring within 3h."""
        if self._donation_repo is None:
            return

        current_time = now or datetime.now(timezone.utc)
        from app.services.donation_service import get_effective_status

        if user.role == UserRole.DONOR:
            for donation in self._donation_repo.list_all():
                if donation.donor_id != user.id:
                    continue
                eff_status = get_effective_status(donation, current_time)
                if eff_status not in {DonationStatus.LISTED, DonationStatus.ACCEPTED}:
                    continue
                hours_left = (donation.pickup_deadline - current_time).total_seconds() / 3600.0
                if 0 < hours_left <= DEADLINE_NEAR_HOURS:
                    self.create_notification(
                        user_id=user.id,
                        notification_type=NotificationType.DEADLINE_NEAR,
                        title="Pickup deadline approaching",
                        message=(
                            f"Your donation '{donation.food_name}' is expiring within "
                            f"{DEADLINE_NEAR_HOURS} hours."
                        ),
                        donation_id=donation.id,
                        dedupe_key=f"deadline_near:{donation.id}:{user.id}",
                        now=current_time,
                    )
        elif user.role == UserRole.NGO and self._match_repo is not None:
            for match in self._match_repo.list_all():
                if match.ngo_id != user.id or match.status != MatchStatus.ACCEPTED:
                    continue
                donation = self._donation_repo.get_by_id(match.donation_id)
                if donation is None:
                    continue
                eff_status = get_effective_status(donation, current_time)
                if eff_status != DonationStatus.ACCEPTED:
                    continue
                hours_left = (donation.pickup_deadline - current_time).total_seconds() / 3600.0
                if 0 < hours_left <= DEADLINE_NEAR_HOURS:
                    self.create_notification(
                        user_id=user.id,
                        notification_type=NotificationType.DEADLINE_NEAR,
                        title="Pickup deadline approaching",
                        message=(
                            f"Accepted donation '{donation.food_name}' is expiring within "
                            f"{DEADLINE_NEAR_HOURS} hours."
                        ),
                        donation_id=donation.id,
                        match_id=match.id,
                        request_id=match.request_id,
                        dedupe_key=f"deadline_near:{donation.id}:{user.id}",
                        now=current_time,
                    )

    def list_notifications(
        self,
        current_user: UserResponse,
        unread_only: bool = False,
        now: datetime | None = None,
    ) -> NotificationListResponse:
        """Compute DEADLINE_NEAR alerts and return caller's notifications + unread_count."""
        current_time = now or datetime.now(timezone.utc)
        self.check_deadline_near_for_user(current_user, now=current_time)

        all_items = self._notification_repo.list_by_user(current_user.id, unread_only=False)
        unread_count = sum(1 for item in all_items if not item.is_read)
        visible_items = [item for item in all_items if not item.is_read] if unread_only else all_items

        return NotificationListResponse(
            unread_count=unread_count,
            notifications=[to_notification_response(item) for item in visible_items],
        )

    def mark_as_read(
        self,
        notification_id: str,
        current_user: UserResponse,
    ) -> NotificationResponse:
        """Mark a single notification as read (owner only)."""
        existing = self._notification_repo.get_by_id(notification_id)
        if existing is None:
            raise NotFoundException("Notification not found.")
        if existing.user_id != current_user.id:
            raise ForbiddenException("You can only manage your own notifications.")

        if existing.is_read:
            return to_notification_response(existing)

        updated = self._notification_repo.update(
            notification_id,
            existing.model_copy(update={"is_read": True}),
        )
        assert updated is not None
        return to_notification_response(updated)

    def mark_all_as_read(self, current_user: UserResponse) -> NotificationListResponse:
        """Mark all unread notifications belonging to the caller as read."""
        self._notification_repo.mark_all_read_for_user(current_user.id)
        items = self._notification_repo.list_by_user(current_user.id, unread_only=False)
        return NotificationListResponse(
            unread_count=0,
            notifications=[to_notification_response(item) for item in items],
        )

    # ==========================================
    # EVENT HELPERS (never notify the actor)
    # ==========================================

    def notify_match_found(
        self,
        *,
        ngo_id: str,
        donation_id: str,
        match_id: str,
        request_id: str,
        food_name: str,
        now: datetime | None = None,
    ) -> None:
        """Notify NGO only when a brand-new PENDING match is created."""
        self.create_notification(
            user_id=ngo_id,
            notification_type=NotificationType.MATCH_FOUND,
            title="New match found",
            message=f"A donation matching your request is available: '{food_name}'.",
            donation_id=donation_id,
            match_id=match_id,
            request_id=request_id,
            now=now,
        )

    def notify_match_accepted(
        self,
        *,
        donor_id: str,
        donation_id: str,
        match_id: str,
        request_id: Optional[str],
        food_name: str,
        direct_claim: bool = False,
        now: datetime | None = None,
    ) -> None:
        """Notify DONOR only when an NGO accepts a match or directly claims a donation."""
        action_text = "claimed" if direct_claim else "accepted"
        self.create_notification(
            user_id=donor_id,
            notification_type=NotificationType.MATCH_ACCEPTED,
            title="Donation accepted",
            message=f"An NGO has {action_text} your donation '{food_name}'.",
            donation_id=donation_id,
            match_id=match_id,
            request_id=request_id,
            now=now,
        )

    def notify_match_rejected(
        self,
        *,
        recipient_id: str,
        donation_id: str,
        match_id: str,
        request_id: Optional[str],
        food_name: str,
        auto_rejected: bool = False,
        now: datetime | None = None,
    ) -> None:
        """Notify DONOR on manual reject, or competing NGO on automatic reject."""
        if auto_rejected:
            title = "Match no longer available"
            message = f"Donation '{food_name}' was accepted by another NGO."
        else:
            title = "Match rejected"
            message = f"An NGO declined the match for your donation '{food_name}'."
        self.create_notification(
            user_id=recipient_id,
            notification_type=NotificationType.MATCH_REJECTED,
            title=title,
            message=message,
            donation_id=donation_id,
            match_id=match_id,
            request_id=request_id,
            now=now,
        )

    def notify_status_changed(
        self,
        *,
        match: MatchInDB,
        actor_role: UserRole,
        to_status: TrackingStatus,
        food_name: str,
        now: datetime | None = None,
    ) -> None:
        """Notify the other party on tracking status change (ADMIN notifies both)."""
        if actor_role == UserRole.NGO:
            recipients = [match.donor_id]
        elif actor_role == UserRole.DONOR:
            recipients = [match.ngo_id]
        else:
            recipients = list(dict.fromkeys([match.donor_id, match.ngo_id]))

        for recipient_id in recipients:
            self.create_notification(
                user_id=recipient_id,
                notification_type=NotificationType.STATUS_CHANGED,
                title="Delivery status updated",
                message=f"Donation '{food_name}' status changed to {to_status.value}.",
                donation_id=match.donation_id,
                match_id=match.id,
                request_id=match.request_id,
                now=now,
            )

    def notify_donation_cancelled(
        self,
        *,
        ngo_id: str,
        donation_id: str,
        match_id: str,
        request_id: Optional[str],
        food_name: str,
        now: datetime | None = None,
    ) -> None:
        """Notify assigned NGO only when a donor cancels an ACCEPTED donation."""
        self.create_notification(
            user_id=ngo_id,
            notification_type=NotificationType.DONATION_CANCELLED,
            title="Donation cancelled",
            message=f"The donor cancelled donation '{food_name}'.",
            donation_id=donation_id,
            match_id=match_id,
            request_id=request_id,
            now=now,
        )

    def notify_request_cancelled(
        self,
        *,
        donor_id: str,
        request_id: str,
        match_id: str,
        donation_id: str,
        food_name: str,
        now: datetime | None = None,
    ) -> None:
        """Notify matching donor when an NGO cancels a linked request."""
        self.create_notification(
            user_id=donor_id,
            notification_type=NotificationType.REQUEST_CANCELLED,
            title="NGO request cancelled",
            message=f"An NGO cancelled a request linked to your donation '{food_name}'.",
            donation_id=donation_id,
            match_id=match_id,
            request_id=request_id,
            now=now,
        )
