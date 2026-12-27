"""Pydantic schemas for user profile endpoints (Phase 2)."""

from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.auth import _strip_optional_str


class UpdateProfileRequest(BaseModel):
    """Request body for PUT /api/users/me.

    All fields are optional so partial updates work cleanly.
    Forbidden fields (id, role, verified, status, created_at, password,
    password_hash, and any unknown field like city/area) are rejected with 422.
    Email is accepted ONLY so the service can ignore it when unchanged or
    return 422 "Email cannot be changed" when different.
    """

    model_config = ConfigDict(extra="forbid")

    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: Optional[EmailStr] = Field(default=None)
    phone: Optional[str] = Field(default=None)
    address: Optional[str] = Field(default=None, min_length=6, max_length=300)
    organization_name: Optional[str] = Field(default=None, max_length=160)
    organization_address: Optional[str] = Field(default=None, max_length=300)
    registration_number: Optional[str] = Field(default=None, max_length=80)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)

    @field_validator("name", "address", mode="before")
    @classmethod
    def strip_required_if_present(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email_if_present(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone_if_present(cls, value: object) -> object:
        if value is None:
            return None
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
