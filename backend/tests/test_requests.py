"""Tests for Phase 4 NGO food-need requests, permissions, rules, filters, and verification guard."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import get_request_repository, get_user_repository
from app.main import create_app
from app.repositories.request_repository import InMemoryRequestRepository
from app.repositories.user_repository import InMemoryUserRepository
from app.schemas.auth import UserStatus
from app.schemas.donation import DonationUnit, FoodCategory, FoodType
from app.schemas.request import NgoRequestInDB, RequestStatus

TEST_JWT_SECRET = "phase4-unit-test-only-secret-key-not-for-prod-123"
TEST_ADMIN_EMAIL = "admin-test@example.com"
TEST_ADMIN_PASSWORD = "TestAdminPassword123!"


def make_test_settings(require_verified_ngo: bool = False) -> Settings:
    return Settings(
        _env_file=None,  # type: ignore[call-arg]
        jwt_secret_key=TEST_JWT_SECRET,
        jwt_algorithm="HS256",
        jwt_access_token_expire_minutes=30,
        admin_name="Test Admin",
        admin_email=TEST_ADMIN_EMAIL,
        admin_password=TEST_ADMIN_PASSWORD,
        require_verified_ngo=require_verified_ngo,
    )


def build_env(require_verified_ngo: bool = False):
    app = create_app()
    user_repo = InMemoryUserRepository()
    request_repo = InMemoryRequestRepository()
    settings = make_test_settings(require_verified_ngo=require_verified_ngo)
    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_request_repository] = lambda: request_repo
    app.dependency_overrides[get_settings] = lambda: settings
    return app, user_repo, request_repo


@pytest.fixture
def env():
    app, user_repo, request_repo = build_env(require_verified_ngo=False)
    with TestClient(app) as client:
        yield client, user_repo, request_repo


@pytest.fixture
def verified_guard_env():
    app, user_repo, request_repo = build_env(require_verified_ngo=True)
    with TestClient(app) as client:
        yield client, user_repo, request_repo


def register_and_login(
    client: TestClient,
    email: str,
    role: str = "NGO",
    org_name: str = "Asha Foundation",
    latitude: float | None = None,
    longitude: float | None = None,
) -> tuple[str, dict[str, object]]:
    payload: dict[str, object] = {
        "name": "Test User",
        "email": email,
        "password": "StrongPassword123",
        "role": role,
        "phone": "+91 98201 11223",
        "address": "18 Gariahat Road, Kolkata 700019",
        "organization_name": org_name,
    }
    if latitude is not None:
        payload["latitude"] = latitude
    if longitude is not None:
        payload["longitude"] = longitude
    reg = client.post("/api/auth/register", json=payload)
    assert reg.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": "StrongPassword123"},
    )
    assert login.status_code == 200
    data = login.json()["data"]
    return data["access_token"], data["user"]


def login_admin(client: TestClient) -> str:
    login = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert login.status_code == 200
    return login.json()["data"]["access_token"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def valid_request_payload(**overrides: object) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    base: dict[str, object] = {
        "food_category": "cooked_meals",
        "food_type": "veg",
        "quantity_needed": 30,
        "unit": "kg",
        "needed_by": (now + timedelta(hours=4)).isoformat().replace("+00:00", "Z"),
        "notes": "Hot vegetarian meals for evening shelter dinner.",
    }
    base.update(overrides)
    return base


def test_role_checks_for_requests_endpoints(env) -> None:
    client, _, _ = env
    ngo1_token, _ = register_and_login(client, "ngo1@example.com", "NGO", "NGO One")
    ngo2_token, _ = register_and_login(client, "ngo2@example.com", "NGO", "NGO Two")
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR", "Donor Kitchen")
    admin_token = login_admin(client)

    # Unauthenticated -> 401
    assert client.post("/api/requests", json=valid_request_payload()).status_code == 401
    assert client.get("/api/requests").status_code == 401

    # DONOR & ADMIN cannot create -> 403
    assert client.post("/api/requests", headers=auth_headers(donor_token), json=valid_request_payload()).status_code == 403
    assert client.post("/api/requests", headers=auth_headers(admin_token), json=valid_request_payload()).status_code == 403

    # DONOR cannot list -> 403
    assert client.get("/api/requests", headers=auth_headers(donor_token)).status_code == 403

    # NGO 1 & NGO 2 create one request each
    r1 = client.post("/api/requests", headers=auth_headers(ngo1_token), json=valid_request_payload(notes="NGO One need"))
    r2 = client.post("/api/requests", headers=auth_headers(ngo2_token), json=valid_request_payload(notes="NGO Two need"))
    assert r1.status_code == 201
    assert r2.status_code == 201

    # NGO sees own only; ADMIN sees all
    ngo1_list = client.get("/api/requests", headers=auth_headers(ngo1_token)).json()["data"]
    assert len(ngo1_list) == 1
    assert ngo1_list[0]["notes"] == "NGO One need"

    admin_list = client.get("/api/requests", headers=auth_headers(admin_token)).json()["data"]
    assert len(admin_list) == 2


def test_validation_enums_timezone_and_forbidden_fields(env) -> None:
    client, _, _ = env
    ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO")
    headers = auth_headers(ngo_token)

    # Valid with aliases and naive IST datetime
    future_date = (datetime.now(timezone.utc) + timedelta(days=5)).strftime("%Y-%m-%d")
    res = client.post(
        "/api/requests",
        headers=headers,
        json=valid_request_payload(
            food_type="non-veg",
            unit="litres",
            needed_by=f"{future_date}T18:30:00",  # IST -> 13:00Z
        ),
    )
    assert res.status_code == 201
    data = res.json()["data"]
    assert data["food_category"] == "COOKED_MEALS"
    assert data["food_type"] == "NON_VEG"
    assert data["unit"] == "liters"
    assert data["status"] == "OPEN"
    assert data["needed_by"] == f"{future_date}T13:00:00Z"
    assert data["created_at"].endswith("Z")
    assert data["updated_at"].endswith("Z")

    # Invalid values -> 422
    assert client.post("/api/requests", headers=headers, json=valid_request_payload(quantity_needed=0)).status_code == 422
    assert client.post("/api/requests", headers=headers, json=valid_request_payload(unit="crates")).status_code == 422
    past = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat().replace("+00:00", "Z")
    assert client.post("/api/requests", headers=headers, json=valid_request_payload(needed_by=past)).status_code == 422
    assert client.post("/api/requests", headers=headers, json=valid_request_payload(latitude=22.55)).status_code == 422
    assert client.post("/api/requests", headers=headers, json=valid_request_payload(extra_field="nope")).status_code == 422


def test_location_fallback_rule(env) -> None:
    client, _, _ = env
    # NGO with profile coords
    ngo_coords_token, _ = register_and_login(
        client, "coords@ngo.com", "NGO", latitude=22.528, longitude=88.3659
    )
    # NGO without profile coords
    ngo_empty_token, _ = register_and_login(client, "empty@ngo.com", "NGO")

    # 1. Explicit request coords override profile coords
    explicit = client.post(
        "/api/requests",
        headers=auth_headers(ngo_coords_token),
        json=valid_request_payload(latitude=22.55, longitude=88.35),
    ).json()["data"]
    assert explicit["latitude"] == 22.55
    assert explicit["longitude"] == 88.35

    # 2. Omitted coords fall back to NGO profile coords
    fallback = client.post(
        "/api/requests",
        headers=auth_headers(ngo_coords_token),
        json=valid_request_payload(),
    ).json()["data"]
    assert fallback["latitude"] == 22.528
    assert fallback["longitude"] == 88.3659

    # 3. Neither has coords -> allowed with null/null
    none_res = client.post(
        "/api/requests",
        headers=auth_headers(ngo_empty_token),
        json=valid_request_payload(),
    )
    assert none_res.status_code == 201
    assert none_res.json()["data"]["latitude"] is None
    assert none_res.json()["data"]["longitude"] is None


def test_ownership_edit_lock_cancel_rules_and_expired(env) -> None:
    client, _, request_repo = env
    owner_token, owner_user = register_and_login(client, "owner@ngo.com", "NGO", "Owner NGO")
    other_token, _ = register_and_login(client, "other@ngo.com", "NGO", "Other NGO")

    req_id = client.post(
        "/api/requests",
        headers=auth_headers(owner_token),
        json=valid_request_payload(),
    ).json()["data"]["id"]

    # Missing -> 404
    assert client.put("/api/requests/req-missing", headers=auth_headers(owner_token), json={"quantity_needed": 10}).status_code == 404
    assert client.patch("/api/requests/req-missing/cancel", headers=auth_headers(owner_token)).status_code == 404

    # Other NGO cannot edit or cancel -> 403
    assert client.put(f"/api/requests/{req_id}", headers=auth_headers(other_token), json={"quantity_needed": 10}).status_code == 403
    assert client.patch(f"/api/requests/{req_id}/cancel", headers=auth_headers(other_token)).status_code == 403

    # Owner edits OPEN request -> 200
    edited = client.put(
        f"/api/requests/{req_id}",
        headers=auth_headers(owner_token),
        json={"quantity_needed": 50, "notes": "Updated notes"},
    )
    assert edited.status_code == 200
    assert edited.json()["data"]["quantity_needed"] == 50
    assert edited.json()["data"]["notes"] == "Updated notes"

    # MATCHED: edit blocked (409), cancel allowed (200)
    stored = request_repo.get_by_id(req_id)
    assert stored is not None
    request_repo.update(req_id, stored.model_copy(update={"status": RequestStatus.MATCHED}))
    assert client.put(f"/api/requests/{req_id}", headers=auth_headers(owner_token), json={"quantity_needed": 60}).status_code == 409

    # FULFILLED: cancel blocked (409)
    request_repo.update(req_id, stored.model_copy(update={"status": RequestStatus.FULFILLED}))
    assert client.patch(f"/api/requests/{req_id}/cancel", headers=auth_headers(owner_token)).status_code == 409

    # MATCHED -> cancel succeeds (200), second cancel -> 409
    request_repo.update(req_id, stored.model_copy(update={"status": RequestStatus.MATCHED}))
    cancelled = client.patch(f"/api/requests/{req_id}/cancel", headers=auth_headers(owner_token))
    assert cancelled.status_code == 200
    assert cancelled.json()["data"]["status"] == "CANCELLED"
    assert client.patch(f"/api/requests/{req_id}/cancel", headers=auth_headers(owner_token)).status_code == 409

    # Overdue OPEN request shows as EXPIRED and blocks edit/cancel (409)
    now = datetime.now(timezone.utc)
    request_repo.create(
        NgoRequestInDB(
            id="req-expired-1",
            ngo_id=str(owner_user["id"]),
            ngo_name="Owner NGO",
            food_category=FoodCategory.BAKERY,
            food_type=FoodType.VEG,
            quantity_needed=15,
            unit=DonationUnit.PACKETS,
            needed_by=now - timedelta(hours=2),
            notes="Past request",
            status=RequestStatus.OPEN,
            created_at=now - timedelta(hours=5),
            updated_at=now - timedelta(hours=5),
        )
    )
    expired_list = client.get("/api/requests?status=EXPIRED", headers=auth_headers(owner_token)).json()["data"]
    assert [r["id"] for r in expired_list] == ["req-expired-1"]
    assert client.put("/api/requests/req-expired-1", headers=auth_headers(owner_token), json={"notes": "Nope"}).status_code == 409
    assert client.patch("/api/requests/req-expired-1/cancel", headers=auth_headers(owner_token)).status_code == 409


def test_list_requests_filters(env) -> None:
    client, _, _ = env
    ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO", "Sunrise Shelter")
    headers = auth_headers(ngo_token)
    now = datetime.now(timezone.utc)

    client.post(
        "/api/requests",
        headers=headers,
        json=valid_request_payload(
            food_category="bakery",
            food_type="veg",
            quantity_needed=15,
            unit="packets",
            needed_by=(now + timedelta(hours=3)).isoformat().replace("+00:00", "Z"),
            notes="Morning breakfast buns",
        ),
    )
    client.post(
        "/api/requests",
        headers=headers,
        json=valid_request_payload(
            food_category="cooked_meals",
            food_type="non-veg",
            quantity_needed=80,
            unit="meals",
            needed_by=(now + timedelta(hours=20)).isoformat().replace("+00:00", "Z"),
            notes="Dinner biryani boxes",
        ),
    )

    assert len(client.get("/api/requests?category=bakery", headers=headers).json()["data"]) == 1
    assert len(client.get("/api/requests?food_type=non-veg", headers=headers).json()["data"]) == 1
    assert len(client.get("/api/requests?min_quantity=50", headers=headers).json()["data"]) == 1
    assert len(client.get("/api/requests?needed_within_hours=5", headers=headers).json()["data"]) == 1
    assert len(client.get("/api/requests?search=breakfast", headers=headers).json()["data"]) == 1
    assert len(client.get("/api/requests?search=sunrise", headers=headers).json()["data"]) == 2


def test_require_verified_ngo_false_allows_unverified_ngo(env) -> None:
    client, _, _ = env
    ngo_token, ngo_user = register_and_login(client, "unverified@ngo.com", "NGO")
    assert ngo_user["verified"] is False
    res = client.post("/api/requests", headers=auth_headers(ngo_token), json=valid_request_payload())
    assert res.status_code == 201


def test_require_verified_ngo_true_blocks_unverified_and_allows_verified(verified_guard_env) -> None:
    client, user_repo, _ = verified_guard_env
    ngo_token, ngo_user = register_and_login(client, "pending@ngo.com", "NGO")
    assert ngo_user["verified"] is False

    # Blocked with 403 and exact required message
    blocked = client.post("/api/requests", headers=auth_headers(ngo_token), json=valid_request_payload())
    assert blocked.status_code == 403
    assert blocked.json()["message"] == "Your NGO account must be verified by an admin before creating requests."

    # Mark verified in repo -> now succeeds (201)
    stored = user_repo.get_by_id(str(ngo_user["id"]))
    assert stored is not None
    user_repo.update(stored.id, stored.model_copy(update={"verified": True, "status": UserStatus.ACTIVE}))

    allowed = client.post("/api/requests", headers=auth_headers(ngo_token), json=valid_request_payload())
    assert allowed.status_code == 201
