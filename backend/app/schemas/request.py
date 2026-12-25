"""Pydantic schemas for NGO food-need requests (Phase 4).

Reuses Phase 3 enums (FoodCategory, FoodType, DonationUnit) and IST -> UTC
datetime normalization rule.
"""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator, model_validator

from app.schemas.auth import _strip_optional_str
from app.schemas.donation import (
    DonationUnit,
    FoodCategory,
    FoodType,
    format_utc_z,
    normalize_category,
    normalize_food_type,
    normalize_unit,
    parse_ist_or_offset_to_utc,
)


class RequestStatus(str, Enum):
    """Lifecycle statuses for an NGO food-need request."""

    OPEN = "OPEN"
    MATCHED = "MATCHED"
    FULFILLED = "FULFILLED"
    CANCELLED = "CANCELLED"
    EXPIRED = "EXPIRED"


class NgoRequestCreate(BaseModel):
    """Request body for POST /api/requests (NGO only)."""

    model_config = ConfigDict(extra="forbid")

    food_category: FoodCategory
    food_type: FoodType
    quantity_needed: float = Field(..., gt=0)
    unit: DonationUnit
    needed_by: datetime
    notes: Optional[str] = Field(default=None, max_length=500)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)

    @field_validator("food_category", mode="before")
    @classmethod
    def _clean_category(cls, value: object) -> object:
        return normalize_category(value)

    @field_validator("food_type", mode="before")
    @classmethod
    def _clean_food_type(cls, value: object) -> object:
        return normalize_food_type(value)

    @field_validator("unit", mode="before")
    @classmethod
    def _clean_unit(cls, value: object) -> object:
        return normalize_unit(value)

    @field_validator("needed_by", mode="before")
    @classmethod
    def _clean_needed_by(cls, value: object) -> datetime:
        return parse_ist_or_offset_to_utc(value)

    @field_validator("notes", mode="before")
    @classmethod
    def _clean_notes(cls, value: object) -> Optional[str]:
        return _strip_optional_str(value)

    @model_validator(mode="after")
    def _check_lat_lng_pair(self) -> "NgoRequestCreate":
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together.")
        return self


class NgoRequestUpdate(BaseModel):
    """Partial update body for PUT /api/requests/{id} (owner NGO only)."""

    model_config = ConfigDict(extra="forbid")

    food_category: Optional[FoodCategory] = None
    food_type: Optional[FoodType] = None
    quantity_needed: Optional[float] = Field(default=None, gt=0)
    unit: Optional[DonationUnit] = None
    needed_by: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)

    @field_validator("food_category", mode="before")
    @classmethod
    def _clean_category(cls, value: object) -> object:
        return None if value is None else normalize_category(value)

    @field_validator("food_type", mode="before")
    @classmethod
    def _clean_food_type(cls, value: object) -> object:
        return None if value is None else normalize_food_type(value)

    @field_validator("unit", mode="before")
    @classmethod
    def _clean_unit(cls, value: object) -> object:
        return None if value is None else normalize_unit(value)

    @field_validator("needed_by", mode="before")
    @classmethod
    def _clean_needed_by(cls, value: object) -> Optional[datetime]:
        return None if value is None else parse_ist_or_offset_to_utc(value)

    @field_validator("notes", mode="before")
    @classmethod
    def _clean_notes(cls, value: object) -> Optional[str]:
        return _strip_optional_str(value)


class NgoRequestInDB(BaseModel):
    """Internal NGO request record stored in the repository."""

    id: str
    ngo_id: str
    ngo_name: str
    food_category: FoodCategory
    food_type: FoodType
    quantity_needed: float
    unit: DonationUnit
    needed_by: datetime
    notes: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: RequestStatus = RequestStatus.OPEN
    created_at: datetime
    updated_at: datetime


class NgoRequestResponse(BaseModel):
    """Public NGO request object returned by the API."""

    id: str
    ngo_id: str
    ngo_name: str
    food_category: FoodCategory
    food_type: FoodType
    quantity_needed: float
    unit: DonationUnit
    needed_by: datetime
    notes: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: RequestStatus
    created_at: datetime
    updated_at: datetime

    @field_serializer("needed_by", "created_at", "updated_at")
    def _serialize_utc_z(self, dt: datetime) -> str:
        return format_utc_z(dt)
