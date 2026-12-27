from datetime import datetime
from typing import Dict, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    fullName: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)
    role: Literal["donor", "ngo", "admin"] = "donor"
    organizationName: Optional[str] = Field(default=None, max_length=180)
    address: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    registrationNumber: Optional[str] = Field(default=None, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: Optional[str] = None
    role: Literal["donor", "ngo", "admin"]
    organizationName: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    verified: bool
    status: str
    joinedAt: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class DonationCreate(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    description: Optional[str] = None
    food_category: Literal[
        "cooked_meals", "produce", "bakery", "dairy", "packaged", "other"
    ] = "other"
    quantity: float = Field(gt=0)
    unit: Literal["kg", "meals", "crates", "packets", "liters"] = "meals"
    pickup_address: str = Field(min_length=3, max_length=255)
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    expiry_time: datetime
    image_url: Optional[str] = Field(default=None, max_length=500)


class ClaimOut(BaseModel):
    id: int
    donation_id: int
    ngo_id: int
    ngo_name: Optional[str] = None
    status: str
    notes: Optional[str] = None
    claimed_at: Optional[datetime] = None
    pickup_scheduled_at: Optional[datetime] = None
    in_transit_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class DonationOut(BaseModel):
    id: int
    donor_id: int
    donor_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    food_category: str
    quantity: float
    unit: str
    pickup_address: str
    lat: float
    lng: float
    expiry_time: datetime
    image_url: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
    claim: Optional[ClaimOut] = None
    urgency_level: Optional[str] = None
    urgency_probabilities: Optional[Dict[str, float]] = None


class ClaimCreate(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=255)


class StatusUpdateRequest(BaseModel):
    status: Literal["pickup_scheduled", "in_transit", "completed", "cancelled"]
    notes: Optional[str] = Field(default=None, max_length=255)


class NGOProfileOut(BaseModel):
    id: int
    user_id: int
    org_name: str
    registration_number: Optional[str] = None
    address: str
    city: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    verification_status: str


class NGOVerifyRequest(BaseModel):
    verification_status: Literal["verified", "rejected"] = "verified"


class UrgencyPredictRequest(BaseModel):
    food_category: Literal[
        "cooked_meals", "produce", "bakery", "dairy", "packaged", "other"
    ] = "other"
    quantity: float = Field(gt=0)
    hours_until_expiry: float = Field(gt=0)
    distance_km: float = Field(default=5.0, ge=0)
    pickup_hour: int = Field(default=14, ge=0, le=23)


class UrgencyPredictResponse(BaseModel):
    urgency_level: str
    probabilities: Dict[str, float]
    model_loaded: bool
