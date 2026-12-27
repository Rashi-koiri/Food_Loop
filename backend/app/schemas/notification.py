"""Pydantic schemas for user notifications (Phase 7)."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, field_serializer

from app.schemas.donation import format_utc_z


class NotificationType(str, Enum):
    """Supported notification event types."""

    MATCH_FOUND = "MATCH_FOUND"
    MATCH_ACCEPTED = "MATCH_ACCEPTED"
    MATCH_REJECTED = "MATCH_REJECTED"
    STATUS_CHANGED = "STATUS_CHANGED"
    DONATION_CANCELLED = "DONATION_CANCELLED"
    REQUEST_CANCELLED = "REQUEST_CANCELLED"
    DEADLINE_NEAR = "DEADLINE_NEAR"


class NotificationInDB(BaseModel):
    """Internal notification record (includes private dedupe_key)."""

    id: str
    user_id: str
    type: NotificationType
    title: str
    message: str
    donation_id: Optional[str] = None
    match_id: Optional[str] = None
    request_id: Optional[str] = None
    is_read: bool = False
    dedupe_key: Optional[str] = None
    created_at: datetime


class NotificationResponse(BaseModel):
    """Public notification object returned by the API (excludes dedupe_key)."""

    id: str
    user_id: str
    type: NotificationType
    title: str
    message: str
    donation_id: Optional[str] = None
    match_id: Optional[str] = None
    request_id: Optional[str] = None
    is_read: bool
    created_at: datetime

    @field_serializer("created_at")
    def _serialize_utc_z(self, dt: datetime) -> str:
        return format_utc_z(dt)


class NotificationListResponse(BaseModel):
    """Response payload for GET /api/notifications and PATCH /read-all."""

    unread_count: int
    notifications: list[NotificationResponse]
