"""Donation business rules, Haversine distance, rule-based urgency, and sample seeding."""

import logging
import math
import secrets
from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING, Any, Optional
from uuid import uuid4

if TYPE_CHECKING:
    from app.services.notification_service import NotificationService
    from app.services.tracking_service import TrackingService

from app.core.exceptions import AppException, ConflictException, ForbiddenException, NotFoundException
from app.core.security import hash_password
from app.repositories.donation_repository import DonationRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserInDB, UserResponse, UserRole, UserStatus
from app.schemas.donation import (
    DonationCreateRequest,
    DonationInDB,
    DonationResponse,
    DonationStatus,
    DonationUnit,
    DonationUpdateRequest,
    FoodCategory,
    FoodType,
    UrgencyLevel,
    normalize_category,
    normalize_food_type,
)

logger = logging.getLogger(__name__)

EARTH_RADIUS_KM = 6371.0

# Editing is allowed ONLY while a donation is in LISTED state (and not expired).
# Cancelling is blocked once picked up or finished (or already cancelled).
NON_CANCELLABLE_STATUSES = {
    DonationStatus.PICKED_UP,
    DonationStatus.IN_TRANSIT,
    DonationStatus.DELIVERED,
    DonationStatus.COMPLETED,
    DonationStatus.CANCELLED,
}

NON_NULLABLE_DONATION_FIELDS = {
    "food_name",
    "food_category",
    "description",
    "quantity",
    "unit",
    "food_type",
    "prepared_at",
    "pickup_deadline",
    "pickup_address",
    "latitude",
    "longitude",
    "contact_person",
    "contact_phone",
}

EDITABLE_DONATION_FIELDS = (
    "food_name",
    "food_category",
    "description",
    "quantity",
    "unit",
    "food_type",
    "prepared_at",
    "pickup_deadline",
    "storage_conditions",
    "allergens",
    "special_instructions",
    "available_pickup_window",
    "pickup_address",
    "area",
    "latitude",
    "longitude",
    "image_url",
    "contact_person",
    "contact_phone",
)


def haversine_distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Compute great-circle distance between two lat/lng points in kilometers."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(EARTH_RADIUS_KM * c, 2)


def calculate_rule_based_urgency(
    pickup_deadline: datetime,
    now: datetime | None = None,
) -> tuple[int, UrgencyLevel]:
    """Compute a simple rule-based urgency score (0-100) and level (NOT ML).

    Based strictly on hours left before pickup_deadline.
    """
    current_time = now or datetime.now(timezone.utc)
    hours_left = (pickup_deadline - current_time).total_seconds() / 3600.0

    if hours_left <= 0:
        return 100, UrgencyLevel.HIGH
    if hours_left <= 2:
        return 95, UrgencyLevel.HIGH
    if hours_left <= 4:
        return 85, UrgencyLevel.HIGH
    if hours_left <= 8:
        return 70, UrgencyLevel.MEDIUM
    if hours_left <= 24:
        return 45, UrgencyLevel.MEDIUM
    if hours_left <= 72:
        return 25, UrgencyLevel.LOW
    return 10, UrgencyLevel.LOW


def get_effective_status(
    donation: DonationInDB,
    now: datetime | None = None,
) -> DonationStatus:
    """Return EXPIRED when a LISTED donation has passed its pickup_deadline."""
    current_time = now or datetime.now(timezone.utc)
    if donation.status == DonationStatus.LISTED and donation.pickup_deadline <= current_time:
        return DonationStatus.EXPIRED
    return donation.status


def to_donation_response(
    donation: DonationInDB,
    now: datetime | None = None,
    distance_km: Optional[float] = None,
) -> DonationResponse:
    """Build a public DonationResponse with computed status and rule-based urgency."""
    current_time = now or datetime.now(timezone.utc)
    score, level = calculate_rule_based_urgency(donation.pickup_deadline, current_time)
    status = get_effective_status(donation, current_time)
    return DonationResponse(
        **donation.model_dump(exclude={"status"}),
        status=status,
        urgency_score=score,
        urgency_level=level,
        distance_km=distance_km,
    )


class DonationService:
    """Handles creating, listing, filtering, editing, cancelling, and seeding donations."""

    def __init__(
        self,
        donation_repo: DonationRepository,
        user_repo: UserRepository,
        tracking_service: Optional["TrackingService"] = None,
        notification_service: Optional["NotificationService"] = None,
    ) -> None:
        self._donation_repo = donation_repo
        self._user_repo = user_repo
        self._tracking_service = tracking_service
        self._notification_service = notification_service

    def create_donation(
        self,
        donor: UserResponse,
        payload: DonationCreateRequest,
        now: datetime | None = None,
    ) -> DonationResponse:
        """Create a new LISTED donation owned by the authenticated DONOR."""
        current_time = now or datetime.now(timezone.utc)
        if payload.pickup_deadline <= current_time:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "pickup_deadline",
                        "message": "pickup_deadline must be in the future.",
                    }
                ],
            )

        donation = DonationInDB(
            id=f"don-{uuid4().hex[:10]}",
            donor_id=donor.id,
            donor_name=donor.organization_name or donor.name,
            **payload.model_dump(),
            status=DonationStatus.LISTED,
            created_at=current_time,
            updated_at=current_time,
        )
        saved = self._donation_repo.create(donation)
        return to_donation_response(saved, now=current_time)

    def get_donation(
        self,
        donation_id: str,
        now: datetime | None = None,
    ) -> DonationResponse:
        """Fetch a single donation by ID or raise 404."""
        donation = self._donation_repo.get_by_id(donation_id)
        if donation is None:
            raise NotFoundException("Donation not found.")
        return to_donation_response(donation, now=now)

    def list_donations(
        self,
        category: Optional[str] = None,
        status: Optional[str] = None,
        food_type: Optional[str] = None,
        min_quantity: Optional[float] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        radius_km: Optional[float] = None,
        search: Optional[str] = None,
        deadline_hours: Optional[float] = None,
        now: datetime | None = None,
    ) -> list[DonationResponse]:
        """List donations applying optional attribute, text, deadline, and Haversine filters."""
        current_time = now or datetime.now(timezone.utc)

        # Validate location query combinations cleanly.
        has_lat = latitude is not None
        has_lng = longitude is not None
        if has_lat != has_lng:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "latitude/longitude",
                        "message": "Both latitude and longitude must be provided together.",
                    }
                ],
            )
        if radius_km is not None and not (has_lat and has_lng):
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "radius_km",
                        "message": "latitude and longitude are required when using radius_km.",
                    }
                ],
            )

        category_filter: Optional[FoodCategory] = None
        if category is not None and category.strip():
            try:
                category_filter = FoodCategory(str(normalize_category(category)))
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "category", "message": f"Invalid food_category: '{category}'."}],
                ) from exc

        status_filter: Optional[DonationStatus] = None
        if status is not None and status.strip():
            try:
                status_filter = DonationStatus(status.strip().upper())
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "status", "message": f"Invalid status: '{status}'."}],
                ) from exc

        food_type_filter: Optional[FoodType] = None
        if food_type is not None and food_type.strip():
            try:
                food_type_filter = FoodType(str(normalize_food_type(food_type)))
            except ValueError as exc:
                raise AppException(
                    message="Validation failed. Please check the submitted fields.",
                    status_code=422,
                    errors=[{"field": "food_type", "message": f"Invalid food_type: '{food_type}'."}],
                ) from exc

        search_lower = search.strip().lower() if search and search.strip() else None
        results: list[DonationResponse] = []

        for item in self._donation_repo.list_all():
            eff_status = get_effective_status(item, current_time)

            if category_filter is not None and item.food_category != category_filter:
                continue
            if status_filter is not None and eff_status != status_filter:
                continue
            if food_type_filter is not None and item.food_type != food_type_filter:
                continue
            if min_quantity is not None and item.quantity < min_quantity:
                continue
            if deadline_hours is not None:
                hours_left = (item.pickup_deadline - current_time).total_seconds() / 3600.0
                if eff_status != DonationStatus.LISTED or hours_left <= 0 or hours_left > deadline_hours:
                    continue
            if search_lower is not None:
                haystack = " ".join(
                    [
                        item.food_name,
                        item.description,
                        item.donor_name,
                        item.area or "",
                        item.pickup_address,
                    ]
                ).lower()
                if search_lower not in haystack:
                    continue

            distance: Optional[float] = None
            if has_lat and has_lng and latitude is not None and longitude is not None:
                distance = haversine_distance_km(latitude, longitude, item.latitude, item.longitude)
                if radius_km is not None and distance > radius_km:
                    continue

            results.append(to_donation_response(item, now=current_time, distance_km=distance))

        if has_lat and has_lng:
            results.sort(key=lambda d: (d.distance_km if d.distance_km is not None else float("inf"), d.pickup_deadline))
        else:
            results.sort(key=lambda d: d.created_at, reverse=True)

        return results

    def update_donation(
        self,
        donation_id: str,
        current_user: UserResponse,
        payload: DonationUpdateRequest,
        now: datetime | None = None,
    ) -> DonationResponse:
        """Edit a LISTED donation owned by the current DONOR."""
        current_time = now or datetime.now(timezone.utc)
        existing = self._donation_repo.get_by_id(donation_id)
        if existing is None:
            raise NotFoundException("Donation not found.")

        if existing.donor_id != current_user.id:
            raise ForbiddenException("You can only edit your own donations.")

        eff_status = get_effective_status(existing, current_time)
        if eff_status != DonationStatus.LISTED:
            raise ConflictException(
                message=f"Donation cannot be edited when its status is {eff_status.value}.",
                errors=[
                    {
                        "field": "status",
                        "message": "Editing is only allowed while the donation status is LISTED.",
                    }
                ],
            )

        fields_set = payload.model_fields_set
        updates: dict[str, Any] = {}
        errors: list[dict[str, str]] = []

        for field_name in EDITABLE_DONATION_FIELDS:
            if field_name not in fields_set:
                continue
            value = getattr(payload, field_name)
            if field_name in NON_NULLABLE_DONATION_FIELDS and value is None:
                errors.append({"field": field_name, "message": f"{field_name} cannot be null."})
                continue
            updates[field_name] = value

        if errors:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=errors,
            )

        merged_prepared = updates.get("prepared_at", existing.prepared_at)
        merged_deadline = updates.get("pickup_deadline", existing.pickup_deadline)

        if merged_deadline <= merged_prepared:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "pickup_deadline",
                        "message": "pickup_deadline must be after prepared_at.",
                    }
                ],
            )
        if merged_deadline <= current_time:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=[
                    {
                        "field": "pickup_deadline",
                        "message": "pickup_deadline must be in the future.",
                    }
                ],
            )

        updates["updated_at"] = current_time
        updated = existing.model_copy(update=updates)
        saved = self._donation_repo.update(donation_id, updated)
        if saved is None:
            raise NotFoundException("Donation not found.")
        return to_donation_response(saved, now=current_time)

    def cancel_donation(
        self,
        donation_id: str,
        current_user: UserResponse,
        now: datetime | None = None,
    ) -> DonationResponse:
        """Cancel a donation owned by the current DONOR (blocked after pickup)."""
        current_time = now or datetime.now(timezone.utc)
        existing = self._donation_repo.get_by_id(donation_id)
        if existing is None:
            raise NotFoundException("Donation not found.")

        if existing.donor_id != current_user.id:
            raise ForbiddenException("You can only cancel your own donations.")

        eff_status = get_effective_status(existing, current_time)
        if existing.status in NON_CANCELLABLE_STATUSES:
            raise ConflictException(
                message=f"Donation cannot be cancelled when its status is {existing.status.value}.",
                errors=[
                    {
                        "field": "status",
                        "message": "Cancelling is blocked once picked up, completed, or already cancelled.",
                    }
                ],
            )
        if eff_status == DonationStatus.EXPIRED:
            raise ConflictException(
                message="Expired donation cannot be cancelled.",
                errors=[{"field": "status", "message": "Donation has already expired."}],
            )

        updated = existing.model_copy(
            update={"status": DonationStatus.CANCELLED, "updated_at": current_time}
        )
        saved = self._donation_repo.update(donation_id, updated)
        if saved is None:
            raise NotFoundException("Donation not found.")
        if existing.status == DonationStatus.ACCEPTED and self._tracking_service is not None:
            self._tracking_service.cancel_accepted_match_by_donor(
                existing.id, current_user, now=current_time
            )
        return to_donation_response(saved, now=current_time)

    def _ensure_sample_donor(
        self,
        email: str,
        name: str,
        organization_name: str,
        phone: str,
        address: str,
        latitude: float,
        longitude: float,
        now: datetime,
    ) -> UserInDB:
        """Create a clearly-marked sample donor with a random unguessable password."""
        existing = self._user_repo.get_by_email(email)
        if existing is not None:
            return existing

        # Generate a random secret at runtime; never print or save the plain password.
        random_password = secrets.token_urlsafe(32)
        donor = UserInDB(
            id=f"usr-sample-{uuid4().hex[:8]}",
            name=name,
            email=email,
            phone=phone,
            role=UserRole.DONOR,
            organization_name=organization_name,
            organization_address=address,
            registration_number=None,
            address=address,
            latitude=latitude,
            longitude=longitude,
            verified=True,
            status=UserStatus.ACTIVE,
            created_at=now,
            password_hash=hash_password(random_password),
        )
        return self._user_repo.create(donor)

    def seed_sample_data(self, now: datetime | None = None) -> int:
        """Seed 2 sample DONOR accounts and Kolkata/Howrah sample donations.

        Idempotent: does nothing if donations already exist in the repository.
        Only called on startup when SEED_SAMPLE_DATA=true.
        """
        if self._donation_repo.list_all():
            return 0

        current_time = now or datetime.now(timezone.utc)
        donor_one = self._ensure_sample_donor(
            email="sample.donor1@foodloop.demo",
            name="Ananya Chatterjee (Sample)",
            organization_name="Saffron Courtyard Kitchen (Sample)",
            phone="+91 98765 00001",
            address="24 Park Street, Park Circus, Kolkata, West Bengal 700016",
            latitude=22.5535,
            longitude=88.3523,
            now=current_time,
        )
        donor_two = self._ensure_sample_donor(
            email="sample.donor2@foodloop.demo",
            name="Kavita Roy (Sample)",
            organization_name="FreshBasket Organic Mart (Sample)",
            phone="+91 99800 00002",
            address="41 Grand Trunk Road, Howrah Maidan, Howrah, West Bengal 711101",
            latitude=22.5858,
            longitude=88.3292,
            now=current_time,
        )

        samples = [
            DonationInDB(
                id="don-sample-1001",
                donor_id=donor_one.id,
                donor_name=donor_one.organization_name or donor_one.name,
                food_name="Steamed Rice & Mixed Vegetable Curry",
                food_category=FoodCategory.COOKED_MEALS,
                description="Afternoon buffet surplus packed safely in clean insulated steel containers.",
                quantity=28,
                unit=DonationUnit.KG,
                food_type=FoodType.VEG,
                prepared_at=current_time - timedelta(hours=2),
                pickup_deadline=current_time + timedelta(hours=3),
                storage_conditions="Hot / Insulated Container",
                allergens="Dairy (paneer)",
                special_instructions="Bring thermal crates. Side service gate opens for vans.",
                available_pickup_window="Within next 3 hours",
                pickup_address="24 Park Street, Park Circus, Kolkata, West Bengal 700016",
                area="Park Street, Kolkata",
                latitude=22.5535,
                longitude=88.3523,
                image_url="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
                contact_person=donor_one.name,
                contact_phone=donor_one.phone,
                status=DonationStatus.LISTED,
                created_at=current_time - timedelta(hours=1),
                updated_at=current_time - timedelta(hours=1),
            ),
            DonationInDB(
                id="don-sample-1002",
                donor_id=donor_one.id,
                donor_name=donor_one.organization_name or donor_one.name,
                food_name="Kolkata Chicken Biryani Meal Boxes",
                food_category=FoodCategory.COOKED_MEALS,
                description="Sealed reception banquet boxes with chicken biryani and cucumber raita.",
                quantity=65,
                unit=DonationUnit.BOXES,
                food_type=FoodType.NON_VEG,
                prepared_at=current_time - timedelta(hours=1),
                pickup_deadline=current_time + timedelta(hours=5),
                storage_conditions="Hot / Insulated Container",
                allergens="Dairy",
                special_instructions="Clearly labelled non-veg boxes. Call 10 minutes before arrival.",
                available_pickup_window="Today evening",
                pickup_address="55 Rashbehari Avenue, Ballygunge, Kolkata, West Bengal 700029",
                area="Ballygunge, Kolkata",
                latitude=22.5174,
                longitude=88.3601,
                image_url="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
                contact_person=donor_one.name,
                contact_phone=donor_one.phone,
                status=DonationStatus.LISTED,
                created_at=current_time - timedelta(minutes=45),
                updated_at=current_time - timedelta(minutes=45),
            ),
            DonationInDB(
                id="don-sample-1003",
                donor_id=donor_one.id,
                donor_name=donor_one.organization_name or donor_one.name,
                food_name="Artisan Multigrain Bread & Buns",
                food_category=FoodCategory.BAKERY,
                description="End-of-day unsold bakery batch sealed in original food-grade bags.",
                quantity=42,
                unit=DonationUnit.PACKETS,
                food_type=FoodType.VEG,
                prepared_at=current_time - timedelta(hours=4),
                pickup_deadline=current_time + timedelta(hours=18),
                storage_conditions="Room Temperature (Dry)",
                allergens="Gluten, wheat",
                special_instructions="Collect from bakery counter.",
                available_pickup_window="Before 9:30 PM",
                pickup_address="22 Camac Street, Kolkata, West Bengal 700016",
                area="Camac Street, Kolkata",
                latitude=22.5502,
                longitude=88.3536,
                image_url="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
                contact_person=donor_one.name,
                contact_phone=donor_one.phone,
                status=DonationStatus.LISTED,
                created_at=current_time - timedelta(hours=2),
                updated_at=current_time - timedelta(hours=2),
            ),
            DonationInDB(
                id="don-sample-1004",
                donor_id=donor_two.id,
                donor_name=donor_two.organization_name or donor_two.name,
                food_name="Farm-Fresh Seasonal Vegetables",
                food_category=FoodCategory.PRODUCE,
                description="Assorted fresh produce including tomatoes, potatoes, spinach, and cauliflower.",
                quantity=55,
                unit=DonationUnit.KG,
                food_type=FoodType.VEG,
                prepared_at=current_time - timedelta(hours=6),
                pickup_deadline=current_time + timedelta(hours=36),
                storage_conditions="Room Temperature (Dry)",
                allergens="None",
                special_instructions="Packed in stackable crates ready for pickup.",
                available_pickup_window="Tomorrow morning or afternoon",
                pickup_address="41 Grand Trunk Road, Howrah Maidan, Howrah, West Bengal 711101",
                area="Howrah Maidan",
                latitude=22.5858,
                longitude=88.3292,
                image_url="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
                contact_person=donor_two.name,
                contact_phone=donor_two.phone,
                status=DonationStatus.LISTED,
                created_at=current_time - timedelta(hours=3),
                updated_at=current_time - timedelta(hours=3),
            ),
            DonationInDB(
                id="don-sample-1005",
                donor_id=donor_two.id,
                donor_name=donor_two.organization_name or donor_two.name,
                food_name="Chilled Pasteurized Milk Cartons",
                food_category=FoodCategory.DAIRY,
                description="Sealed dairy cartons from store rotation, kept refrigerated continuously.",
                quantity=24,
                unit=DonationUnit.LITERS,
                food_type=FoodType.VEG,
                prepared_at=current_time - timedelta(hours=12),
                pickup_deadline=current_time + timedelta(hours=96),
                storage_conditions="Refrigerated (0-4 C)",
                allergens="Dairy",
                special_instructions="Bring cooler box for transport.",
                available_pickup_window="10:00 AM - 6:00 PM",
                pickup_address="101 Salt Lake Sector V, Bidhannagar, Kolkata, West Bengal 700091",
                area="Salt Lake Sector V",
                latitude=22.5735,
                longitude=88.4331,
                image_url="https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=800&q=80",
                contact_person=donor_two.name,
                contact_phone=donor_two.phone,
                status=DonationStatus.LISTED,
                created_at=current_time - timedelta(hours=5),
                updated_at=current_time - timedelta(hours=5),
            ),
        ]

        for sample in samples:
            self._donation_repo.create(sample)

        logger.info("Seeded %d sample donations owned by 2 sample DONOR accounts.", len(samples))
        return len(samples)
