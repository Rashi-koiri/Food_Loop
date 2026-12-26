"""Pydantic schemas for rule-based matching and match management (Phase 5)."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, field_serializer

from app.schemas.donation import format_utc_z


class MatchStatus(str, Enum):
    """Lifecycle statuses for a donation/NGO match record."""

    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"
    EXPIRED = "EXPIRED"


class MatchInDB(BaseModel):
    """Internal match record stored in the repository."""

    id: str
    donation_id: str
    request_id: Optional[str] = None
    ngo_id: str
    donor_id: str
    rule_score: float = Field(..., ge=0.0, le=100.0)
    ml_urgency: Optional[str] = None
    ml_probability: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    ml_probabilities: Optional[dict[str, float]] = None
    ml_available: bool = False
    final_score: float = Field(..., ge=0.0, le=100.0)
    reasons: list[str] = Field(default_factory=list)
    distance_km: Optional[float] = None
    status: MatchStatus = MatchStatus.PENDING
    created_at: datetime
    updated_at: datetime


class MatchResponse(BaseModel):
    """Public match object returned by the API."""

    id: str
    donation_id: str
    request_id: Optional[str] = None
    ngo_id: str
    donor_id: str
    rule_score: float
    ml_urgency: Optional[str] = None
    ml_probability: Optional[float] = None
    ml_probabilities: Optional[dict[str, float]] = None
    ml_available: bool
    final_score: float
    reasons: list[str]
    distance_km: Optional[float] = None
    status: MatchStatus
    created_at: datetime
    updated_at: datetime

    @field_serializer("created_at", "updated_at")
    def _serialize_utc_z(self, dt: datetime) -> str:
        return format_utc_z(dt)
