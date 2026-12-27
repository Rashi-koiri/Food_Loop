"""Pydantic schemas for admin operations and dashboard counts (Phase 8)."""

from enum import Enum

from pydantic import BaseModel, ConfigDict, field_validator


class VerifyAction(str, Enum):
    """Allowed actions for PATCH /api/admin/users/{user_id}/verify."""

    VERIFY = "verify"
    REJECT = "reject"


class VerifyUserRequest(BaseModel):
    """Optional request body for PATCH /api/admin/users/{user_id}/verify."""

    model_config = ConfigDict(extra="forbid")

    action: VerifyAction = VerifyAction.VERIFY

    @field_validator("action", mode="before")
    @classmethod
    def _normalize_action(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value


class AdminDashboardResponse(BaseModel):
    """Real live platform totals and status counts for GET /api/admin/dashboard."""

    total_users: int
    total_donors: int
    total_ngos: int
    total_admins: int
    pending_verification_ngos: int
    verified_ngos: int
    total_donations: int
    donations_by_status: dict[str, int]
    total_requests: int
    requests_by_status: dict[str, int]
    total_matches: int
    matches_by_status: dict[str, int]
    total_notifications: int
    unread_notifications: int
