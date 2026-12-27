"""Tests for Phase 3 donations, filters, Haversine sorting, rules, seeding, and Rule 9 stub."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import get_donation_repository, get_user_repository
from app.core.exceptions import AppException
from app.main import create_app
from app.repositories.donation_repository import InMemoryDonationRepository
from app.repositories.user_repository import InMemoryUserRepository
from app.schemas.donation import DonationInDB, DonationStatus, DonationUnit, FoodCategory, FoodType
from app.services.donation_service import calculate_rule_based_urgency, haversine_distance_km
from app.services.prediction_service import PlaceholderPredictionService

TEST_JWT_SECRET = "phase3-unit-test-only-secret-key-not-for-prod-123"


def make_test_settings(seed_sample_data: bool = False) -> Settings:
    return Settings(
        _env_file=None,  # type: ignore[call-arg]
        jwt_secret_key=TEST_JWT_SECRET,
        jwt_algorithm="HS256",
        jwt_access_token_expire_minutes=30,
        admin_name="Test Admin",
        admin_email="admin-test@example.com",
        admin_password="TestAdminPassword123!",
        seed_sample_data=seed_sample_data,
    )


@pytest.fixture
def env():
    app = create_app()
    user_repo = InMemoryUserRepository()
    donation_repo = InMemoryDonationRepository()
    settings = make_test_settings(seed_sample_data=False)

    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_donation_repository] = lambda: donation_repo
    app.dependency_overrides[get_settings] = lambda: settings

    with TestClient(app) as client:
        yield client, user_repo, donation_repo


def register_and_login(
    client: TestClient,
    email: str,
    role: str = "DONOR",
    org_name: str = "Test Kitchen",
) -> tuple[str, dict[str, object]]:
    payload = {
        "name": "Test User",
        "email": email,
        "password": "StrongPassword123",
        "role": role,
        "phone": "+91 98765 43210",
        "address": "24 Park Street, Kolkata 700016",
        "organization_name": org_name,
    }
    reg = client.post("/api/auth/register", json=payload)
    assert reg.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": "StrongPassword123"},
    )
    assert login.status_code == 200
    data = login.json()["data"]
    return data["access_token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def valid_donation_payload(**overrides: object) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    base: dict[str, object] = {
        "food_name": "Steamed Rice & Curry",
        "food_category": "cooked_meals",
        "description": "Fresh afternoon buffet surplus packed in steel containers.",
        "quantity": 25,
        "unit": "kg",
        "food_type": "veg",
        "prepared_at": (now - timedelta(hours=1)).isoformat().replace("+00:00", "Z"),
        "pickup_deadline": (now + timedelta(hours=3)).isoformat().replace("+00:00", "Z"),
        "storage_conditions": "Hot / Insulated Container",
        "allergens": "Dairy",
        "special_instructions": "Bring thermal crates.",
        "available_pickup_window": "Today 6-8 PM",
        "pickup_address": "24 Park Street, Kolkata 700016",
        "area": "Park Street, Kolkata",
        "latitude": 22.5535,
        "longitude": 88.3523,
        "image_url": "https://example.com/food.jpg",
        "contact_person": "Ananya",
        "contact_phone": "+91 98765 43210",
    }
    base.update(overrides)
    return base


def test_create_donation_roles_and_rule_based_urgency(env) -> None:
    client, _, _ = env
    donor_token, donor_user = register_and_login(client, "donor1@example.com", "DONOR")
    ngo_token, _ = register_and_login(client, "ngo1@example.com", "NGO", org_name="Hope NGO")

    # Unauthenticated -> 401
    assert client.post("/api/donations", json=valid_donation_payload()).status_code == 401

    # NGO -> 403
    assert (
        client.post(
            "/api/donations",
            headers=auth_headers(ngo_token),
            json=valid_donation_payload(),
        ).status_code
        == 403
    )

    # DONOR -> 201
    res = client.post(
        "/api/donations",
        headers=auth_headers(donor_token),
        json=valid_donation_payload(food_type="non-veg", unit="litres"),
    )
    assert res.status_code == 201
    data = res.json()["data"]
    assert data["donor_id"] == donor_user["id"]
    assert data["food_category"] == "COOKED_MEALS"
    assert data["food_type"] == "NON_VEG"
    assert data["unit"] == "liters"  # alias normalized
    assert data["status"] == "LISTED"
    assert data["urgency_score"] == 85
    assert data["urgency_level"] == "HIGH"
    assert data["prepared_at"].endswith("Z")
    assert data["pickup_deadline"].endswith("Z")
    assert data["created_at"].endswith("Z")
    assert data["updated_at"].endswith("Z")


def test_create_donation_validation_rules(env) -> None:
    client, _, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
    headers = auth_headers(donor_token)
    now = datetime.now(timezone.utc)

    # Drop crates unit -> 422
    assert (
        client.post("/api/donations", headers=headers, json=valid_donation_payload(unit="crates")).status_code
        == 422
    )
    # Quantity <= 0 -> 422
    assert (
        client.post("/api/donations", headers=headers, json=valid_donation_payload(quantity=0)).status_code
        == 422
    )
    # Past deadline -> 422
    past = (now - timedelta(hours=2)).isoformat().replace("+00:00", "Z")
    earlier = (now - timedelta(hours=4)).isoformat().replace("+00:00", "Z")
    assert (
        client.post(
            "/api/donations",
            headers=headers,
            json=valid_donation_payload(prepared_at=earlier, pickup_deadline=past),
        ).status_code
        == 422
    )
    # Deadline before prepared_at -> 422
    assert (
        client.post(
            "/api/donations",
            headers=headers,
            json=valid_donation_payload(
                prepared_at=(now + timedelta(hours=5)).isoformat().replace("+00:00", "Z"),
                pickup_deadline=(now + timedelta(hours=2)).isoformat().replace("+00:00", "Z"),
            ),
        ).status_code
        == 422
    )
    # Base64 image rejected -> 422
    base64_res = client.post(
        "/api/donations",
        headers=headers,
        json=valid_donation_payload(image_url="data:image/png;base64,iVBORw0KGgo="),
    )
    assert base64_res.status_code == 422
    assert any("Base64" in err["message"] for err in base64_res.json()["errors"])

    # Over 500 char image_url rejected -> 422
    long_url = "https://example.com/" + ("a" * 500)
    assert (
        client.post("/api/donations", headers=headers, json=valid_donation_payload(image_url=long_url)).status_code
        == 422
    )


def test_naive_datetime_treated_as_ist_and_converted_to_utc_z(env) -> None:
    client, _, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")

    # 18:30 IST on a future date == 13:00 UTC
    future_date = (datetime.now(timezone.utc) + timedelta(days=5)).strftime("%Y-%m-%d")
    res = client.post(
        "/api/donations",
        headers=auth_headers(donor_token),
        json=valid_donation_payload(
            prepared_at=f"{future_date}T12:00:00",
            pickup_deadline=f"{future_date}T18:30:00",
        ),
    )
    assert res.status_code == 201
    data = res.json()["data"]
    assert data["prepared_at"] == f"{future_date}T06:30:00Z"
    assert data["pickup_deadline"] == f"{future_date}T13:00:00Z"

    # Explicit offset +05:30 produces the exact same UTC timestamp
    res2 = client.post(
        "/api/donations",
        headers=auth_headers(donor_token),
        json=valid_donation_payload(
            prepared_at=f"{future_date}T12:00:00+05:30",
            pickup_deadline=f"{future_date}T18:30:00+05:30",
        ),
    )
    assert res2.status_code == 201
    assert res2.json()["data"]["pickup_deadline"] == f"{future_date}T13:00:00Z"


def test_ownership_edit_lock_and_cancel_rules(env) -> None:
    client, _, donation_repo = env
    owner_token, _ = register_and_login(client, "owner@example.com", "DONOR")
    other_token, _ = register_and_login(client, "other@example.com", "DONOR")

    created = client.post(
        "/api/donations",
        headers=auth_headers(owner_token),
        json=valid_donation_payload(),
    ).json()["data"]
    donation_id = created["id"]

    # Missing donation -> 404
    assert client.get("/api/donations/don-missing").status_code == 404

    # Other donor cannot edit or cancel -> 403
    assert (
        client.put(
            f"/api/donations/{donation_id}",
            headers=auth_headers(other_token),
            json={"food_name": "Hacked"},
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/donations/{donation_id}/cancel",
            headers=auth_headers(other_token),
        ).status_code
        == 403
    )

    # Owner can edit while LISTED -> 200
    edit_res = client.put(
        f"/api/donations/{donation_id}",
        headers=auth_headers(owner_token),
        json={"quantity": 40, "food_name": "Updated Rice & Curry"},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["data"]["quantity"] == 40
    assert edit_res.json()["data"]["food_name"] == "Updated Rice & Curry"

    # Once MATCHED, editing is blocked (409), cancelling is still allowed!
    stored = donation_repo.get_by_id(donation_id)
    assert stored is not None
    donation_repo.update(donation_id, stored.model_copy(update={"status": DonationStatus.MATCHED}))
    assert (
        client.put(
            f"/api/donations/{donation_id}",
            headers=auth_headers(owner_token),
            json={"quantity": 50},
        ).status_code
        == 409
    )

    # Once PICKED_UP, cancelling is blocked (409)
    donation_repo.update(donation_id, stored.model_copy(update={"status": DonationStatus.PICKED_UP}))
    assert (
        client.patch(
            f"/api/donations/{donation_id}/cancel",
            headers=auth_headers(owner_token),
        ).status_code
        == 409
    )

    # Back to ACCEPTED -> owner CAN cancel -> 200, second cancel -> 409
    donation_repo.update(donation_id, stored.model_copy(update={"status": DonationStatus.ACCEPTED}))
    cancel_res = client.patch(
        f"/api/donations/{donation_id}/cancel",
        headers=auth_headers(owner_token),
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["data"]["status"] == "CANCELLED"
    assert (
        client.patch(
            f"/api/donations/{donation_id}/cancel",
            headers=auth_headers(owner_token),
        ).status_code
        == 409
    )


def test_expired_virtual_status_and_filters_with_haversine(env) -> None:
    client, _, donation_repo = env
    donor_token, donor_user = register_and_login(client, "donor@example.com", "DONOR")
    headers = auth_headers(donor_token)
    now = datetime.now(timezone.utc)

    # Near Park Street (veg, bakery, 20 packets, 3h deadline)
    client.post(
        "/api/donations",
        headers=headers,
        json=valid_donation_payload(
            food_name="Fresh Bread",
            food_category="bakery",
            food_type="veg",
            quantity=20,
            unit="packets",
            latitude=22.5535,
            longitude=88.3523,
            pickup_deadline=(now + timedelta(hours=3)).isoformat().replace("+00:00", "Z"),
            area="Park Street",
        ),
    )
    # Slightly further (Howrah, ~4.3 km away, non-veg, cooked_meals, 60 boxes, 10h deadline)
    client.post(
        "/api/donations",
        headers=headers,
        json=valid_donation_payload(
            food_name="Chicken Biryani",
            food_category="cooked_meals",
            food_type="non-veg",
            quantity=60,
            unit="boxes",
            latitude=22.5858,
            longitude=88.3292,
            pickup_deadline=(now + timedelta(hours=10)).isoformat().replace("+00:00", "Z"),
            area="Howrah Maidan",
        ),
    )
    # Farther away (Salt Lake Sector V, ~8.6 km away, veg, produce, 100 kg, 48h deadline)
    client.post(
        "/api/donations",
        headers=headers,
        json=valid_donation_payload(
            food_name="Seasonal Veggies",
            food_category="produce",
            food_type="veg",
            quantity=100,
            unit="kg",
            latitude=22.5735,
            longitude=88.4331,
            pickup_deadline=(now + timedelta(hours=48)).isoformat().replace("+00:00", "Z"),
            area="Salt Lake",
        ),
    )
    # Insert one already-past-deadline LISTED donation directly to verify EXPIRED status
    donation_repo.create(
        DonationInDB(
            id="don-expired-1",
            donor_id=str(donor_user["id"]),
            donor_name="Test Kitchen",
            food_name="Old Pastries",
            food_category=FoodCategory.BAKERY,
            description="Already past deadline listing.",
            quantity=10,
            unit=DonationUnit.PACKETS,
            food_type=FoodType.VEG,
            prepared_at=now - timedelta(hours=10),
            pickup_deadline=now - timedelta(hours=1),
            pickup_address="1 Park Street, Kolkata",
            latitude=22.5535,
            longitude=88.3523,
            contact_person="Ananya",
            contact_phone="+91 98765 43210",
            status=DonationStatus.LISTED,
            created_at=now - timedelta(hours=9),
            updated_at=now - timedelta(hours=9),
        )
    )

    # EXPIRED virtual status filter
    expired_res = client.get("/api/donations?status=EXPIRED")
    assert expired_res.status_code == 200
    assert [d["id"] for d in expired_res.json()["data"]] == ["don-expired-1"]
    assert expired_res.json()["data"][0]["status"] == "EXPIRED"

    # Category + food_type + min_quantity
    assert len(client.get("/api/donations?category=cooked_meals&food_type=non-veg").json()["data"]) == 1
    assert len(client.get("/api/donations?min_quantity=55").json()["data"]) == 2
    assert len(client.get("/api/donations?search=biryani").json()["data"]) == 1
    assert len(client.get("/api/donations?deadline_hours=4").json()["data"]) == 1

    # Haversine radius filter sorted nearest-first from Park Street
    geo_res = client.get("/api/donations?latitude=22.5535&longitude=88.3523&radius_km=6&status=LISTED")
    assert geo_res.status_code == 200
    geo_data = geo_res.json()["data"]
    assert [d["food_name"] for d in geo_data] == ["Fresh Bread", "Chicken Biryani"]
    assert geo_data[0]["distance_km"] == 0.0
    assert geo_data[1]["distance_km"] > 0

    # Invalid partial location params -> 422
    assert client.get("/api/donations?radius_km=5").status_code == 422
    assert client.get("/api/donations?latitude=22.55").status_code == 422


def test_seed_sample_data_flag_controls_seeding() -> None:
    # False -> empty store
    app_empty = create_app()
    empty_users = InMemoryUserRepository()
    empty_donations = InMemoryDonationRepository()
    app_empty.dependency_overrides[get_user_repository] = lambda: empty_users
    app_empty.dependency_overrides[get_donation_repository] = lambda: empty_donations
    app_empty.dependency_overrides[get_settings] = lambda: make_test_settings(seed_sample_data=False)
    with TestClient(app_empty) as client:
        assert client.get("/api/donations").json()["data"] == []

    # True -> 2 sample donors + 5 sample donations with relative future deadlines
    app_seeded = create_app()
    seeded_users = InMemoryUserRepository()
    seeded_donations = InMemoryDonationRepository()
    app_seeded.dependency_overrides[get_user_repository] = lambda: seeded_users
    app_seeded.dependency_overrides[get_donation_repository] = lambda: seeded_donations
    app_seeded.dependency_overrides[get_settings] = lambda: make_test_settings(seed_sample_data=True)
    with TestClient(app_seeded) as client:
        data = client.get("/api/donations").json()["data"]
        assert len(data) == 5
        donors = [u for u in seeded_users.list_all() if u.role.value == "DONOR"]
        assert len(donors) == 2
        assert all(d["status"] == "LISTED" for d in data)


def test_helpers_and_prediction_service_placeholder_501() -> None:
    # Haversine sanity check (~0 for same point, ~4.3 km Park Street -> Howrah)
    assert haversine_distance_km(22.5535, 88.3523, 22.5535, 88.3523) == 0.0
    dist = haversine_distance_km(22.5535, 88.3523, 22.5858, 88.3292)
    assert 3.5 < dist < 5.0

    # Rule-based urgency sanity check
    now = datetime.now(timezone.utc)
    assert calculate_rule_based_urgency(now + timedelta(hours=1), now)[0] == 95
    assert calculate_rule_based_urgency(now + timedelta(hours=12), now)[0] == 45
    assert calculate_rule_based_urgency(now + timedelta(days=5), now)[0] == 10

    # Rule 9 placeholder returns 501 and no fake predictions
    stub = PlaceholderPredictionService()
    with pytest.raises(AppException) as exc_info:
        stub.predict_urgency("cooked_meals", 40, 2.5, 5.0, 14)
    assert exc_info.value.status_code == 501

    with pytest.raises(AppException) as exc_info2:
        stub.predict_demand("Park Street", "cooked_meals", "2026-12-25..2026-12-31")
    assert exc_info2.value.status_code == 501
