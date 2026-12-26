"""Pydantic schemas for donation tracking and status history (Phase 6)."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from app.schemas.auth import UserRole, _strip_optional_str
from app.schemas.donation import DonationStatus, format_utc_z


class TrackingStatus(str, Enum):
    """Delivery tracking statuses for an accepted match."""

    ACCEPTED = "ACCEPTED"
    PICKED_UP = "PICKED_UP"
    IN_TRANSIT = "IN_TRANSIT"
    DELIVERED = "DELIVERED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class TrackingUpdateRequest(BaseModel):
    """Request body for POST /api/tracking/{match_id}."""

    model_config = ConfigDict(extra="forbid")

    status: TrackingStatus
    note: Optional[str] = Field(default=None, max_length=500)

    @field_validator("status", mode="before")
    @classmethod
    def _normalize_status(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("note", mode="before")
    @classmethod
    def _clean_note(cls, value: object) -> Optional[str]:
        return _strip_optional_str(value)


class TrackingHistoryEntry(BaseModel):
    """One recorded status transition in a match's tracking history."""

    id: str
    match_id: str
    from_status: Optional[TrackingStatus] = None
    to_status: TrackingStatus
    changed_by_id: str
    changed_by_role: UserRole
    changed_by_name: str
    note: Optional[str] = None
    timestamp: datetime

    @field_serializer("timestamp")
    def _serialize_utc_z(self, dt: datetime) -> str:
        return format_utc_z(dt)


class TrackingResponse(BaseModel):
    """Current tracking state plus chronological history for a match."""

    match_id: str
    donation_id: str
    request_id: Optional[str] = None
    current_status: TrackingStatus
    donation_status: DonationStatus
    allowed_next_statuses: list[TrackingStatus]
    history: list[TrackingHistoryEntry]
