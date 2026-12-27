"""Tests for Phase 8 admin endpoints, real dashboard counts, filters, and NGO verify/reject flow."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import (
    get_donation_repository,
    get_match_repository,
    get_notification_repository,
    get_prediction_service,
    get_request_repository,
    get_tracking_repository,
    get_user_repository,
)
from app.main import create_app
from app.repositories.donation_repository import InMemoryDonationRepository
from app.repositories.match_repository import InMemoryMatchRepository
from app.repositories.notification_repository import InMemoryNotificationRepository
from app.repositories.request_repository import InMemoryRequestRepository
from app.repositories.tracking_repository import InMemoryTrackingRepository
from app.repositories.user_repository import InMemoryUserRepository
from app.services.prediction_service import PlaceholderPredictionService

TEST_JWT_SECRET = "phase8-unit-test-only-secret-key-not-for-prod-123"
TEST_ADMIN_EMAIL = "admin-p8@example.com"
TEST_ADMIN_PASSWORD = "TestAdminPassword123!"
TEST_USER_PASSWORD = "StrongPassword123"


def make_test_settings(*, require_verified_ngo: bool = False) -> Settings:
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


def build_env(*, require_verified_ngo: bool = False):
    app = create_app()
    user_repo = InMemoryUserRepository()
    donation_repo = InMemoryDonationRepository()
    request_repo = InMemoryRequestRepository()
    match_repo = InMemoryMatchRepository()
    tracking_repo = InMemoryTrackingRepository()
    notification_repo = InMemoryNotificationRepository()
    settings = make_test_settings(require_verified_ngo=require_verified_ngo)

    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_donation_repository] = lambda: donation_repo
    app.dependency_overrides[get_request_repository] = lambda: request_repo
    app.dependency_overrides[get_match_repository] = lambda: match_repo
    app.dependency_overrides[get_tracking_repository] = lambda: tracking_repo
    app.dependency_overrides[get_notification_repository] = lambda: notification_repo
    app.dependency_overrides[get_prediction_service] = lambda: PlaceholderPredictionService()
    app.dependency_overrides[get_settings] = lambda: settings

    return app, donation_repo, request_repo


@pytest.fixture
def env():
    app, donation_repo, request_repo = build_env(require_verified_ngo=False)
    with TestClient(app) as client:
        yield client, donation_repo, request_repo


@pytest.fixture
def verified_env():
    app, donation_repo, request_repo = build_env(require_verified_ngo=True)
    with TestClient(app) as client:
        yield client, donation_repo, request_repo


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def login_admin(client: TestClient) -> tuple[str, dict[str, object]]:
    resp = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    return data["access_token"], data["user"]


def register_and_login(
    client: TestClient,
    email: str,
    role: str,
    *,
    name: str = "Test User",
    org_name: str = "Test Org",
) -> tuple[str, dict[str, object]]:
    payload = {
        "name": name,
        "email": email,
        "password": TEST_USER_PASSWORD,
        "role": role,
        "phone": "+91 98765 43210",
        "address": "24 Park Street, Kolkata 700016",
        "organization_name": org_name,
        "latitude": 22.5535,
        "longitude": 88.3523,
    }
    assert client.post("/api/auth/register", json=payload).status_code == 201
    login = client.post("/api/auth/login", json={"email": email, "password": TEST_USER_PASSWORD})
    assert login.status_code == 200
    data = login.json()["data"]
    return data["access_token"], data["user"]


def create_donation(
    client: TestClient,
    donor_token: str,
    *,
    food_name: str = "Cooked Veg Rice",
    category: str = "cooked_meals",
    food_type: str = "VEG",
    area: str = "Park Street",
) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    payload = {
        "food_name": food_name,
        "food_category": category,
        "food_type": food_type,
        "description": "Freshly prepared surplus food",
        "quantity": 20,
        "unit": "meals",
        "prepared_at": (now - timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pickup_deadline": (now + timedelta(hours=8)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pickup_address": "24 Park Street, Kolkata 700016",
        "area": area,
        "latitude": 22.5535,
        "longitude": 88.3523,
        "contact_person": "Kitchen Manager",
        "contact_phone": "+91 98765 43210",
    }
    resp = client.post("/api/donations", json=payload, headers=auth_headers(donor_token))
    assert resp.status_code == 201
    return resp.json()["data"]


def make_request_payload() -> dict[str, object]:
    now = datetime.now(timezone.utc)
    return {
        "food_category": "cooked_meals",
        "food_type": "VEG",
        "quantity_needed": 20,
        "unit": "meals",
        "needed_by": (now + timedelta(hours=10)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "notes": "Community shelter dinner",
    }


def test_admin_endpoints_require_admin_role(env):
    client, _, _ = env
    donor_token, donor = register_and_login(client, "donor@example.com", "donor", name="D1")
    ngo_token, ngo = register_and_login(client, "ngo@example.com", "ngo", name="N1", org_name="NGO One")

    endpoints = [
        ("GET", "/api/admin/dashboard"),
        ("GET", "/api/admin/users"),
        ("PATCH", f"/api/admin/users/{ngo['id']}/verify"),
        ("GET", "/api/admin/donations"),
        ("GET", "/api/admin/matches"),
    ]

    for method, url in endpoints:
        assert client.request(method, url).status_code == 401
        assert client.request(method, url, headers=auth_headers(donor_token)).status_code == 403
        assert client.request(method, url, headers=auth_headers(ngo_token)).status_code == 403

    # Verify non-admin cannot verify even another donor.
    assert (
        client.patch(
            f"/api/admin/users/{donor['id']}/verify",
            headers=auth_headers(ngo_token),
        ).status_code
        == 403
    )


def test_admin_dashboard_real_counts_including_expired(env):
    client, donation_repo, request_repo = env
    admin_token, _ = login_admin(client)
    donor_token, _ = register_and_login(client, "d1@example.com", "donor", name="D1", org_name="Kitchen A")
    ngo1_token, ngo1 = register_and_login(client, "n1@example.com", "ngo", name="N1", org_name="NGO One")
    _, ngo2 = register_and_login(client, "n2@example.com", "ngo", name="N2", org_name="NGO Two")

    # Verify NGO1, reject NGO2.
    assert (
        client.patch(f"/api/admin/users/{ngo1['id']}/verify", headers=auth_headers(admin_token)).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/admin/users/{ngo2['id']}/verify",
            json={"action": "reject"},
            headers=auth_headers(admin_token),
        ).status_code
        == 200
    )

    # Create 1 active donation, 1 expired donation, 1 active request, 1 expired request.
    active_donation = create_donation(client, donor_token, food_name="Active Rice")
    expired_donation = create_donation(client, donor_token, food_name="Expired Soup")
    stored_d = donation_repo.get_by_id(expired_donation["id"])
    assert stored_d is not None
    donation_repo.update(
        stored_d.id,
        stored_d.model_copy(
            update={"pickup_deadline": datetime.now(timezone.utc) - timedelta(minutes=15)}
        ),
    )

    r_active = client.post("/api/requests", json=make_request_payload(), headers=auth_headers(ngo1_token))
    assert r_active.status_code == 201
    r_expired = client.post("/api/requests", json=make_request_payload(), headers=auth_headers(ngo1_token))
    assert r_expired.status_code == 201
    stored_r = request_repo.get_by_id(r_expired.json()["data"]["id"])
    assert stored_r is not None
    request_repo.update(
        stored_r.id,
        stored_r.model_copy(update={"needed_by": datetime.now(timezone.utc) - timedelta(minutes=15)}),
    )

    # Generate 1 PENDING match (fires 1 MATCH_FOUND notification for NGO1).
    rec = client.get("/api/matches/recommended", headers=auth_headers(ngo1_token))
    assert rec.status_code == 200
    assert len(rec.json()["data"]) == 1
    assert rec.json()["data"][0]["donation_id"] == active_donation["id"]

    # Register one more pending NGO.
    register_and_login(client, "n3@example.com", "ngo", name="N3", org_name="NGO Three")

    dash_resp = client.get("/api/admin/dashboard", headers=auth_headers(admin_token))
    assert dash_resp.status_code == 200
    dash = dash_resp.json()["data"]

    assert dash["total_users"] == 5  # 1 admin + 1 donor + 3 NGOs
    assert dash["total_donors"] == 1
    assert dash["total_ngos"] == 3
    assert dash["total_admins"] == 1
    assert dash["verified_ngos"] == 1
    assert dash["pending_verification_ngos"] == 1
    assert dash["total_donations"] == 2
    assert dash["donations_by_status"]["LISTED"] == 1
    assert dash["donations_by_status"]["EXPIRED"] == 1
    assert dash["total_requests"] == 2
    assert dash["requests_by_status"]["OPEN"] == 1
    assert dash["requests_by_status"]["EXPIRED"] == 1
    assert dash["total_matches"] == 1
    assert dash["matches_by_status"]["PENDING"] == 1
    assert dash["total_notifications"] == 1
    assert dash["unread_notifications"] == 1


def test_admin_list_users_filters_and_verify_reject_rules(env):
    client, _, _ = env
    admin_token, admin_user = login_admin(client)
    _, donor = register_and_login(
        client, "donor-k@example.com", "donor", name="Ananya", org_name="Saffron Kitchen"
    )
    _, ngo1 = register_and_login(
        client, "ngo-a@example.com", "ngo", name="Rohan", org_name="Asha Foundation"
    )
    _, ngo2 = register_and_login(
        client, "ngo-b@example.com", "ngo", name="Priya", org_name="Sewa Kitchen"
    )

    # Error cases for verify endpoint.
    assert (
        client.patch("/api/admin/users/usr-missing/verify", headers=auth_headers(admin_token)).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/admin/users/{donor['id']}/verify", headers=auth_headers(admin_token)
        ).status_code
        == 409
    )
    assert (
        client.patch(
            f"/api/admin/users/{admin_user['id']}/verify", headers=auth_headers(admin_token)
        ).status_code
        == 409
    )
    assert (
        client.patch(
            f"/api/admin/users/{ngo1['id']}/verify",
            json={"action": "maybe"},
            headers=auth_headers(admin_token),
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/admin/users/{ngo1['id']}/verify",
            json={"action": "verify", "extra": True},
            headers=auth_headers(admin_token),
        ).status_code
        == 422
    )

    # Default body-less PATCH verifies NGO1 -> verified=True, status=ACTIVE.
    v1 = client.patch(f"/api/admin/users/{ngo1['id']}/verify", headers=auth_headers(admin_token))
    assert v1.status_code == 200
    assert v1.json()["data"]["verified"] is True
    assert v1.json()["data"]["status"] == "ACTIVE"

    # Reject NGO2 -> verified=False, status=REJECTED.
    v2 = client.patch(
        f"/api/admin/users/{ngo2['id']}/verify",
        json={"action": "reject"},
        headers=auth_headers(admin_token),
    )
    assert v2.status_code == 200
    assert v2.json()["data"]["verified"] is False
    assert v2.json()["data"]["status"] == "REJECTED"

    # Filters & no password hashes leaked.
    all_users = client.get("/api/admin/users", headers=auth_headers(admin_token)).json()["data"]
    assert len(all_users) == 4
    assert all("password_hash" not in u and "password" not in u for u in all_users)

    ngos = client.get("/api/admin/users?role=ngo", headers=auth_headers(admin_token)).json()["data"]
    assert {u["id"] for u in ngos} == {ngo1["id"], ngo2["id"]}

    unverified = client.get(
        "/api/admin/users?verified=false", headers=auth_headers(admin_token)
    ).json()["data"]
    assert [u["id"] for u in unverified] == [ngo2["id"]]

    rejected = client.get(
        "/api/admin/users?status=REJECTED", headers=auth_headers(admin_token)
    ).json()["data"]
    assert [u["id"] for u in rejected] == [ngo2["id"]]

    searched = client.get(
        "/api/admin/users?search=saffron", headers=auth_headers(admin_token)
    ).json()["data"]
    assert [u["id"] for u in searched] == [donor["id"]]

    assert (
        client.get("/api/admin/users?role=SUPERUSER", headers=auth_headers(admin_token)).status_code
        == 422
    )
    assert (
        client.get("/api/admin/users?status=UNKNOWN", headers=auth_headers(admin_token)).status_code
        == 422
    )


def test_admin_donations_and_matches_filters(env):
    client, donation_repo, _ = env
    admin_token, _ = login_admin(client)
    donor1_token, donor1 = register_and_login(
        client, "d1@example.com", "donor", name="D1", org_name="Kitchen One"
    )
    donor2_token, donor2 = register_and_login(
        client, "d2@example.com", "donor", name="D2", org_name="Kitchen Two"
    )
    ngo_token, ngo = register_and_login(client, "n1@example.com", "ngo", name="N1", org_name="NGO One")

    d1 = create_donation(
        client, donor1_token, food_name="Veg Biryani", category="cooked_meals", food_type="VEG", area="Park Street"
    )
    d2 = create_donation(
        client, donor2_token, food_name="Chicken Curry", category="cooked_meals", food_type="NON_VEG", area="Salt Lake"
    )
    d3 = create_donation(
        client, donor2_token, food_name="Whole Wheat Bread", category="bakery", food_type="VEG", area="New Town"
    )

    # Mark d3 expired.
    stored_d3 = donation_repo.get_by_id(d3["id"])
    assert stored_d3 is not None
    donation_repo.update(
        stored_d3.id,
        stored_d3.model_copy(
            update={"pickup_deadline": datetime.now(timezone.utc) - timedelta(minutes=20)}
        ),
    )

    # Create a match (direct claim on d1) and a PENDING match on d2.
    claim = client.post(f"/api/matches/claim/{d1['id']}", headers=auth_headers(ngo_token))
    assert claim.status_code == 201
    client.post("/api/requests", json=make_request_payload(), headers=auth_headers(ngo_token))
    client.get("/api/matches/recommended", headers=auth_headers(ngo_token))

    # Donation filters.
    assert len(client.get("/api/admin/donations", headers=auth_headers(admin_token)).json()["data"]) == 3
    assert (
        [
            x["id"]
            for x in client.get("/api/admin/donations?status=EXPIRED", headers=auth_headers(admin_token)).json()["data"]
        ]
        == [d3["id"]]
    )
    assert (
        [
            x["id"]
            for x in client.get("/api/admin/donations?category=bakery", headers=auth_headers(admin_token)).json()["data"]
        ]
        == [d3["id"]]
    )
    assert (
        [
            x["id"]
            for x in client.get("/api/admin/donations?food_type=NON_VEG", headers=auth_headers(admin_token)).json()["data"]
        ]
        == [d2["id"]]
    )
    assert (
        {
            x["id"]
            for x in client.get(
                f"/api/admin/donations?donor_id={donor2['id']}", headers=auth_headers(admin_token)
            ).json()["data"]
        }
        == {d2["id"], d3["id"]}
    )
    assert (
        [
            x["id"]
            for x in client.get("/api/admin/donations?search=biryani", headers=auth_headers(admin_token)).json()["data"]
        ]
        == [d1["id"]]
    )
    assert (
        client.get("/api/admin/donations?status=NOPE", headers=auth_headers(admin_token)).status_code
        == 422
    )

    # Match filters.
    all_matches = client.get("/api/admin/matches", headers=auth_headers(admin_token)).json()["data"]
    assert len(all_matches) == 2

    accepted_matches = client.get(
        "/api/admin/matches?status=ACCEPTED", headers=auth_headers(admin_token)
    ).json()["data"]
    assert len(accepted_matches) == 1
    assert accepted_matches[0]["donation_id"] == d1["id"]

    by_donor = client.get(
        f"/api/admin/matches?donor_id={donor1['id']}&ngo_id={ngo['id']}",
        headers=auth_headers(admin_token),
    ).json()["data"]
    assert len(by_donor) == 1
    assert by_donor[0]["donation_id"] == d1["id"]

    by_donation = client.get(
        f"/api/admin/matches?donation_id={d2['id']}",
        headers=auth_headers(admin_token),
    ).json()["data"]
    assert len(by_donation) == 1
    assert by_donation[0]["status"] == "PENDING"

    assert (
        client.get("/api/admin/matches?status=BAD", headers=auth_headers(admin_token)).status_code
        == 422
    )


def test_full_ngo_verification_flow_when_required(verified_env):
    client, _, _ = verified_env
    admin_token, _ = login_admin(client)
    donor_token, _ = register_and_login(client, "donor@example.com", "donor", name="D1")
    ngo_token, ngo = register_and_login(
        client, "new-ngo@example.com", "ngo", name="New NGO Lead", org_name="Hope Meals"
    )
    donation = create_donation(client, donor_token, food_name="Fresh Meals")

    # 1. Freshly registered (PENDING_VERIFICATION) NGO is blocked (403).
    assert (
        client.post("/api/requests", json=make_request_payload(), headers=auth_headers(ngo_token)).status_code
        == 403
    )
    assert (
        client.post(f"/api/matches/claim/{donation['id']}", headers=auth_headers(ngo_token)).status_code
        == 403
    )

    # 2. Admin rejects the NGO -> REJECTED behaves like unverified (still 403).
    rej = client.patch(
        f"/api/admin/users/{ngo['id']}/verify",
        json={"action": "reject"},
        headers=auth_headers(admin_token),
    )
    assert rej.status_code == 200
    assert rej.json()["data"]["status"] == "REJECTED"
    assert rej.json()["data"]["verified"] is False
    assert (
        client.post("/api/requests", json=make_request_payload(), headers=auth_headers(ngo_token)).status_code
        == 403
    )
    assert (
        client.post(f"/api/matches/claim/{donation['id']}", headers=auth_headers(ngo_token)).status_code
        == 403
    )

    # 3. Admin verifies the NGO -> now ACTIVE & verified=True, can create requests and claim!
    ver = client.patch(
        f"/api/admin/users/{ngo['id']}/verify",
        json={"action": "verify"},
        headers=auth_headers(admin_token),
    )
    assert ver.status_code == 200
    assert ver.json()["data"]["status"] == "ACTIVE"
    assert ver.json()["data"]["verified"] is True

    req_resp = client.post(
        "/api/requests", json=make_request_payload(), headers=auth_headers(ngo_token)
    )
    assert req_resp.status_code == 201
    claim_resp = client.post(
        f"/api/matches/claim/{donation['id']}", headers=auth_headers(ngo_token)
    )
    assert claim_resp.status_code == 201
