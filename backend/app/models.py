from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    DECIMAL,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    TIMESTAMP,
    func,
)
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(191), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)
    role = Column(Enum("donor", "ngo", "admin"), nullable=False, default="donor")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, nullable=False, server_default=func.current_timestamp())
    updated_at = Column(
        TIMESTAMP,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
    )

    ngo_profile = relationship(
        "NGOProfile",
        foreign_keys="NGOProfile.user_id",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    donations = relationship("Donation", back_populates="donor", cascade="all, delete-orphan")
    claims = relationship("Claim", back_populates="ngo", cascade="all, delete-orphan")


class NGOProfile(Base):
    __tablename__ = "ngo_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    org_name = Column(String(180), nullable=False)
    registration_number = Column(String(100), nullable=True)
    address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=True)
    lat = Column(DECIMAL(9, 6), nullable=True)
    lng = Column(DECIMAL(9, 6), nullable=True)
    verification_status = Column(
        Enum("pending", "verified", "rejected"),
        nullable=False,
        default="pending",
    )
    verified_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(TIMESTAMP, nullable=True)
    created_at = Column(TIMESTAMP, nullable=False, server_default=func.current_timestamp())

    user = relationship("User", foreign_keys=[user_id], back_populates="ngo_profile")


class Donation(Base):
    __tablename__ = "donations"

    id = Column(Integer, primary_key=True, index=True)
    donor_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(180), nullable=False)
    description = Column(Text, nullable=True)
    food_category = Column(
        Enum("cooked_meals", "produce", "bakery", "dairy", "packaged", "other"),
        nullable=False,
        default="other",
    )
    quantity = Column(DECIMAL(10, 2), nullable=False)
    unit = Column(
        Enum("kg", "meals", "crates", "packets", "liters"),
        nullable=False,
        default="meals",
    )
    pickup_address = Column(String(255), nullable=False)
    lat = Column(DECIMAL(9, 6), nullable=False)
    lng = Column(DECIMAL(9, 6), nullable=False)
    expiry_time = Column(DateTime, nullable=False)
    image_url = Column(String(500), nullable=True)
    status = Column(
        Enum("available", "claimed", "in_transit", "completed", "expired", "cancelled"),
        nullable=False,
        default="available",
    )
    created_at = Column(TIMESTAMP, nullable=False, server_default=func.current_timestamp())
    updated_at = Column(
        TIMESTAMP,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
    )

    donor = relationship("User", back_populates="donations")
    claim = relationship("Claim", back_populates="donation", uselist=False, cascade="all, delete-orphan")


class Claim(Base):
    __tablename__ = "claims"

    id = Column(Integer, primary_key=True, index=True)
    donation_id = Column(Integer, ForeignKey("donations.id", ondelete="CASCADE"), nullable=False, unique=True)
    ngo_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(
        Enum("claimed", "pickup_scheduled", "in_transit", "completed", "cancelled"),
        nullable=False,
        default="claimed",
    )
    notes = Column(String(255), nullable=True)
    claimed_at = Column(TIMESTAMP, nullable=False, server_default=func.current_timestamp())
    pickup_scheduled_at = Column(TIMESTAMP, nullable=True)
    in_transit_at = Column(TIMESTAMP, nullable=True)
    completed_at = Column(TIMESTAMP, nullable=True)

    donation = relationship("Donation", back_populates="claim")
    ngo = relationship("User", back_populates="claims")
