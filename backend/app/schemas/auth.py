"""Pydantic schemas for users and authentication endpoints."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class UserRole(str, Enum):
    """All supported user roles stored and returned by the API."""

    DONOR = "DONOR"
    NGO = "NGO"
    ADMIN = "ADMIN"


class PublicUserRole(str, Enum):
    """Roles allowed during self-registration (ADMIN is strictly excluded)."""

    DONOR = "DONOR"
    NGO = "NGO"


class UserStatus(str, Enum):
    """Account lifecycle statuses."""

    ACTIVE = "ACTIVE"
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    REJECTED = "REJECTED"


def _strip_optional_str(value: object) -> Optional[str]:
    """Trim whitespace and turn empty strings into None."""
    if value is None:
        return None
    if isinstance(value, str):
        cleaned = value.strip()
        return cleaned if cleaned else None
    return str(value).strip() or None


class RegisterRequest(BaseModel):
    """Request body for POST /api/auth/register (snake_case per Frontend Contract)."""

    model_config = ConfigDict(extra="ignore")

    name: str = Field(..., min_length=2, max_length=120, description="Full name of the user")
    email: EmailStr = Field(..., description="Unique email address")
    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Account password (minimum 8 characters)",
    )
    role: PublicUserRole = Field(..., description="Account role: DONOR or NGO (case-insensitive)")
    phone: str = Field(..., description="Contact phone number")
    address: str = Field(..., min_length=6, max_length=300, description="Primary address")
    organization_name: Optional[str] = Field(
        default=None,
        max_length=160,
        description="Organization name (required for NGO, optional for DONOR)",
    )
    organization_address: Optional[str] = Field(
        default=None,
        max_length=300,
        description="Registered organization office address (optional)",
    )
    registration_number: Optional[str] = Field(
        default=None,
        max_length=80,
        description="NGO registration number (optional)",
    )
    latitude: Optional[float] = Field(
        default=None,
        ge=-90.0,
        le=90.0,
        description="Optional latitude between -90 and 90",
    )
    longitude: Optional[float] = Field(
        default=None,
        ge=-180.0,
        le=180.0,
        description="Optional longitude between -180 and 180",
    )

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role(cls, value: object) -> object:
        """Accept case-insensitive roles (e.g. 'donor', 'NGO') and block ADMIN."""
        if isinstance(value, str):
            upper = value.strip().upper()
            if upper == UserRole.ADMIN.value:
                raise ValueError("ADMIN accounts cannot be created through self-registration.")
            return upper
        return value

    @field_validator("name", "address", mode="before")
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, value: object) -> object:
        if not isinstance(value, str):
            raise ValueError("Phone number must be a string.")
        cleaned = value.strip()
        digits = "".join(ch for ch in cleaned if ch.isdigit())
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Enter a valid phone number (10 to 15 digits).")
        return cleaned

    @field_validator("organization_name", "organization_address", "registration_number", mode="before")
    @classmethod
    def clean_optional_fields(cls, value: object) -> Optional[str]:
        return _strip_optional_str(value)

    @model_validator(mode="after")
    def require_org_name_for_ngo(self) -> "RegisterRequest":
        if self.role == PublicUserRole.NGO and not self.organization_name:
            raise ValueError("organization_name is required for NGO accounts.")
        return self


class LoginRequest(BaseModel):
    """Request body for POST /api/auth/login.

    Note: Per Frontend Contract, login applies NO password minimum-length rule.
    """

    email: EmailStr = Field(..., description="Registered email address")
    password: str = Field(..., min_length=1, description="Account password")

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value


class UserResponse(BaseModel):
    """Public user object returned by the API (never contains passwords or hashes)."""

    id: str
    name: str
    email: EmailStr
    phone: str
    role: UserRole
    organization_name: Optional[str] = None
    organization_address: Optional[str] = None
    registration_number: Optional[str] = None
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    verified: bool
    status: UserStatus
    created_at: datetime


class UserInDB(UserResponse):
    """Internal user record stored in the repository (includes Argon2 password hash)."""

    password_hash: str


class LoginResponse(BaseModel):
    """Data payload returned on successful login."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse
