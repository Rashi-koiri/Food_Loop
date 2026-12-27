"""Notification routes: list own notifications, mark one read, mark all read."""

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse

from app.core.dependencies import get_current_user, get_notification_service
from app.core.responses import success_response
from app.schemas.auth import UserResponse
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("", summary="List current user's notifications with unread count")
def list_notifications(
    unread_only: bool = Query(default=False, description="Return only unread notifications"),
    current_user: UserResponse = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service),
) -> JSONResponse:
    """Return own notifications (newest first), running DEADLINE_NEAR check on fetch."""
    result = notification_service.list_notifications(current_user, unread_only=unread_only)
    return success_response(
        status_code=200,
        message="Notifications retrieved successfully",
        data=result,
    )


# Registered before /{notification_id}/read so FastAPI matches "read-all" literally.
@router.patch("/read-all", summary="Mark all of current user's notifications as read")
def mark_all_notifications_read(
    current_user: UserResponse = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service),
) -> JSONResponse:
    """Extra endpoint beyond original task list matching DashboardHeader 'Mark all read'."""
    result = notification_service.mark_all_as_read(current_user)
    return success_response(
        status_code=200,
        message="All notifications marked as read",
        data=result,
    )


@router.patch("/{notification_id}/read", summary="Mark a single notification as read")
def mark_notification_read(
    notification_id: str,
    current_user: UserResponse = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service),
) -> JSONResponse:
    """Mark one notification as read (owner only; 403 non-owner, 404 missing)."""
    notification = notification_service.mark_as_read(notification_id, current_user)
    return success_response(
        status_code=200,
        message="Notification marked as read",
        data=notification,
    )
