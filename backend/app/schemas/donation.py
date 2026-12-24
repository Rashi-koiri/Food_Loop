"""Pydantic schemas for donation listings and filters (Phase 3).

Follows the Phase 3 Frontend Contract in backend/docs/WORKFLOW.md:
- snake_case field names aligned with SQL and ML categories
- Naive datetimes are treated as IST (UTC+5:30); always stored/returned as UTC (Z)
- image_url accepts optional http/https URLs up to 500 chars; rejects base64 data URLs
- urgency_score and urgency_level are rule-based (not ML)
"""

from datetime import datetime, timedelta, timezone
from enum import Enum
from typing import Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_serializer,
    field_validator,
    model_validator,
)

from app.schemas.auth import _strip_optional_str

# Fixed IST offset (UTC+5:30) — no extra timezone package needed.
IST_TIMEZONE = timezone(timedelta(hours=5, minutes=30))


class FoodCategory(str, Enum):
    """Donation food categories matching SQL and ML category codes."""

    COOKED_MEALS = "COOKED_MEALS"
    PRODUCE = "PRODUCE"
    BAKERY = "BAKERY"
    DAIRY = "DAIRY"
    PACKAGED = "PACKAGED"
    OTHER = "OTHER"


class FoodType(str, Enum):
    """Dietary type for a donation."""

    VEG = "VEG"
    NON_VEG = "NON_VEG"


class DonationUnit(str, Enum):
    """Allowed quantity units ('litres' accepted as alias for 'liters'; 'crates' dropped)."""

    KG = "kg"
    MEALS = "meals"
    PACKETS = "packets"
    BOXES = "boxes"
    LITERS = "liters"


class DonationStatus(str, Enum):
    """Full lifecycle statuses for a donation."""

    LISTED = "LISTED"
    MATCHED = "MATCHED"
    ACCEPTED = "ACCEPTED"
    PICKED_UP = "PICKED_UP"
    IN_TRANSIT = "IN_TRANSIT"
    DELIVERED = "DELIVERED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"


class UrgencyLevel(str, Enum):
    """Rule-based urgency bucket derived from time left before pickup_deadline."""

    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


def parse_ist_or_offset_to_utc(value: object) -> datetime:
    """Parse an ISO datetime (or datetime object) and normalize it to UTC.

    - Naive datetimes (no timezone offset / Z) are treated as IST (UTC+5:30).
    - Datetimes with an explicit offset or Z are converted to UTC.
    """
    if isinstance(value, str):
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Datetime value cannot be empty.")
        if cleaned.endswith("Z"):
            cleaned = f"{cleaned[:-1]}+00:00"
        dt = datetime.fromisoformat(cleaned)
    elif isinstance(value, datetime):
        dt = value
    else:
        raise ValueError("Must be a valid ISO-8601 datetime string.")

    if dt.tzinfo is None or dt.utcoffset() is None:
        dt = dt.replace(tzinfo=IST_TIMEZONE)
    return dt.astimezone(timezone.utc)


def format_utc_z(dt: datetime) -> str:
    """Serialize a datetime as a UTC ISO-8601 string ending in Z."""
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def normalize_category(value: object) -> object:
    if isinstance(value, str):
        return value.strip().upper().replace(" ", "_").replace("-", "_")
    return value


def normalize_food_type(value: object) -> object:
    if isinstance(value, str):
        cleaned = value.strip().upper().replace("-", "_").replace(" ", "_")
        return cleaned
    return value


def normalize_unit(value: object) -> object:
    if isinstance(value, str):
        cleaned = value.strip().lower()
        if cleaned == "litres":
            return "liters"
        return cleaned
    return value


def validate_image_url(value: object) -> Optional[str]:
    cleaned = _strip_optional_str(value)
    if cleaned is None:
        return None
    lower = cleaned.lower()
    if lower.startswith("data:"):
        raise ValueError(
            "Base64 data URLs are not allowed. Provide an http:// or https:// image_url instead."
        )
    if len(cleaned) > 500:
        raise ValueError("image_url must be at most 500 characters.")
    if not (lower.startswith("http://") or lower.startswith("https://")):
        raise ValueError("image_url must start with http:// or https://.")
    return cleaned


def validate_contact_phone(value: object) -> str:
    if not isinstance(value, str):
        raise ValueError("contact_phone must be a string.")
    cleaned = value.strip()
    digits = "".join(ch for ch in cleaned if ch.isdigit())
    if len(digits) < 10 or len(digits) > 15:
        raise ValueError("Enter a valid phone number (10 to 15 digits).")
    return cleaned


class DonationCreateRequest(BaseModel):
    """Request body for POST /api/donations (DONOR only)."""

    model_config = ConfigDict(extra="forbid")

    food_name: str = Field(..., min_length=2, max_length=180)
    food_category: FoodCategory
    description: str = Field(..., min_length=10, max_length=2000)
    quantity: float = Field(..., gt=0)
    unit: DonationUnit
    food_type: FoodType
    prepared_at: datetime
    pickup_deadline: datetime
    storage_conditions: Optional[str] = Field(default=None, max_length=200)
    allergens: Optional[str] = Field(default=None, max_length=300)
    special_instructions: Optional[str] = Field(default=None, max_length=500)
    available_pickup_window: Optional[str] = Field(default=None, max_length=120)
    pickup_address: str = Field(..., min_length=6, max_length=300)
    area: Optional[str] = Field(default=None, max_length=120)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    image_url: Optional[str] = Field(default=None, max_length=500)
    contact_person: str = Field(..., min_length=2, max_length=120)
    contact_phone: str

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

    @field_validator("prepared_at", "pickup_deadline", mode="before")
    @classmethod
    def _clean_datetime(cls, value: object) -> datetime:
        return parse_ist_or_offset_to_utc(value)

    @field_validator("image_url", mode="before")
    @classmethod
    def _clean_image_url(cls, value: object) -> Optional[str]:
        return validate_image_url(value)

    @field_validator("contact_phone", mode="before")
    @classmethod
    def _clean_phone(cls, value: object) -> str:
        return validate_contact_phone(value)

    @field_validator("food_name", "description", "pickup_address", "contact_person", mode="before")
    @classmethod
    def _strip_required(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator(
        "storage_conditions",
        "allergens",
        "special_instructions",
        "available_pickup_window",
        "area",
        mode="before",
    )
    @classmethod
    def _strip_optional(cls, value: object) -> Optional[str]:
        return _strip_optional_str(value)

    @model_validator(mode="after")
    def _check_deadline_after_prepared(self) -> "DonationCreateRequest":
        if self.pickup_deadline <= self.prepared_at:
            raise ValueError("pickup_deadline must be after prepared_at.")
        return self


class DonationUpdateRequest(BaseModel):
    """Partial update body for PUT /api/donations/{id} (owner DONOR only)."""

    model_config = ConfigDict(extra="forbid")

    food_name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    food_category: Optional[FoodCategory] = None
    description: Optional[str] = Field(default=None, min_length=10, max_length=2000)
    quantity: Optional[float] = Field(default=None, gt=0)
    unit: Optional[DonationUnit] = None
    food_type: Optional[FoodType] = None
    prepared_at: Optional[datetime] = None
    pickup_deadline: Optional[datetime] = None
    storage_conditions: Optional[str] = Field(default=None, max_length=200)
    allergens: Optional[str] = Field(default=None, max_length=300)
    special_instructions: Optional[str] = Field(default=None, max_length=500)
    available_pickup_window: Optional[str] = Field(default=None, max_length=120)
    pickup_address: Optional[str] = Field(default=None, min_length=6, max_length=300)
    area: Optional[str] = Field(default=None, max_length=120)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    image_url: Optional[str] = Field(default=None, max_length=500)
    contact_person: Optional[str] = Field(default=None, min_length=2, max_length=120)
    contact_phone: Optional[str] = None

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

    @field_validator("prepared_at", "pickup_deadline", mode="before")
    @classmethod
    def _clean_datetime(cls, value: object) -> Optional[datetime]:
        return None if value is None else parse_ist_or_offset_to_utc(value)

    @field_validator("image_url", mode="before")
    @classmethod
    def _clean_image_url(cls, value: object) -> Optional[str]:
        return validate_image_url(value)

    @field_validator("contact_phone", mode="before")
    @classmethod
    def _clean_phone(cls, value: object) -> Optional[str]:
        return None if value is None else validate_contact_phone(value)

    @field_validator("food_name", "description", "pickup_address", "contact_person", mode="before")
    @classmethod
    def _strip_required(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator(
        "storage_conditions",
        "allergens",
        "special_instructions",
        "available_pickup_window",
        "area",
        mode="before",
    )
    @classmethod
    def _strip_optional(cls, value: object) -> Optional[str]:
        return _strip_optional_str(value)


class DonationInDB(BaseModel):
    """Internal donation record stored in the repository."""

    id: str
    donor_id: str
    donor_name: str
    food_name: str
    food_category: FoodCategory
    description: str
    quantity: float
    unit: DonationUnit
    food_type: FoodType
    prepared_at: datetime
    pickup_deadline: datetime
    storage_conditions: Optional[str] = None
    allergens: Optional[str] = None
    special_instructions: Optional[str] = None
    available_pickup_window: Optional[str] = None
    pickup_address: str
    area: Optional[str] = None
    latitude: float
    longitude: float
    image_url: Optional[str] = None
    contact_person: str
    contact_phone: str
    status: DonationStatus = DonationStatus.LISTED
    created_at: datetime
    updated_at: datetime


class DonationResponse(BaseModel):
    """Public donation object returned by the API."""

    id: str
    donor_id: str
    donor_name: str
    food_name: str
    food_category: FoodCategory
    description: str
    quantity: float
    unit: DonationUnit
    food_type: FoodType
    prepared_at: datetime
    pickup_deadline: datetime
    storage_conditions: Optional[str] = None
    allergens: Optional[str] = None
    special_instructions: Optional[str] = None
    available_pickup_window: Optional[str] = None
    pickup_address: str
    area: Optional[str] = None
    latitude: float
    longitude: float
    image_url: Optional[str] = None
    contact_person: str
    contact_phone: str
    status: DonationStatus
    urgency_score: int = Field(..., description="Rule-based score (0-100), not ML")
    urgency_level: UrgencyLevel = Field(..., description="Rule-based bucket (LOW/MEDIUM/HIGH), not ML")
    distance_km: Optional[float] = Field(
        default=None,
        description="Haversine distance in km when latitude/longitude query params are provided",
    )
    created_at: datetime
    updated_at: datetime

    @field_serializer("prepared_at", "pickup_deadline", "created_at", "updated_at")
    def _serialize_utc_z(self, dt: datetime) -> str:
        return format_utc_z(dt)
