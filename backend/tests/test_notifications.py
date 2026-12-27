"""Tests for Phase 7 notifications, deduplication, privacy, ownership, and read state."""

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

TEST_JWT_SECRET = "phase7-unit-test-only-secret-key-not-for-prod-123"
TEST_ADMIN_EMAIL = "admin-p7@example.com"
TEST_ADMIN_PASSWORD = "TestAdminPassword123!"
TEST_USER_PASSWORD = "StrongPassword123"
TEST_PHONE = "+91 98765 43210"

EXPECTED_NOTIFICATION_KEYS = {
    "id",
    "user_id",
    "type",
    "title",
    "message",
    "donation_id",
    "match_id",
    "request_id",
    "is_read",
    "created_at",
}


def make_test_settings() -> Settings:
    return Settings(
        _env_file=None,  # type: ignore[call-arg]
        jwt_secret_key=TEST_JWT_SECRET,
        jwt_algorithm="HS256",
        jwt_access_token_expire_minutes=30,
        admin_name="Test Admin",
        admin_email=TEST_ADMIN_EMAIL,
        admin_password=TEST_ADMIN_PASSWORD,
    )


@pytest.fixture
def env():
    app = create_app()
    user_repo = InMemoryUserRepository()
    donation_repo = InMemoryDonationRepository()
    request_repo = InMemoryRequestRepository()
    match_repo = InMemoryMatchRepository()
    tracking_repo = InMemoryTrackingRepository()
    notification_repo = InMemoryNotificationRepository()
    settings = make_test_settings()

    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_donation_repository] = lambda: donation_repo
    app.dependency_overrides[get_request_repository] = lambda: request_repo
    app.dependency_overrides[get_match_repository] = lambda: match_repo
    app.dependency_overrides[get_tracking_repository] = lambda: tracking_repo
    app.dependency_overrides[get_notification_repository] = lambda: notification_repo
    app.dependency_overrides[get_prediction_service] = lambda: PlaceholderPredictionService()
    app.dependency_overrides[get_settings] = lambda: settings

    with TestClient(app) as client:
        yield client, donation_repo, notification_repo


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register_and_login(
    client: TestClient,
    email: str,
    role: str,
    org_name: str = "Test Org",
) -> tuple[str, dict[str, object]]:
    payload = {
        "name": org_name,
        "email": email,
        "password": TEST_USER_PASSWORD,
        "role": role,
        "phone": TEST_PHONE,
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


def login_admin(client: TestClient) -> str:
    login = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert login.status_code == 200
    return login.json()["data"]["access_token"]


def create_donation(
    client: TestClient,
    donor_token: str,
    *,
    food_name: str = "Cooked Veg Rice",
    hours_until_deadline: float = 10,
) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    payload = {
        "food_name": food_name,
        "food_category": "cooked_meals",
        "food_type": "VEG",
        "description": "Freshly prepared meals packed in clean containers",
        "quantity": 25,
        "unit": "meals",
        "prepared_at": (now - timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pickup_deadline": (now + timedelta(hours=hours_until_deadline)).strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        ),
        "pickup_address": "24 Park Street, Kolkata 700016",
        "area": "Park Street",
        "latitude": 22.5535,
        "longitude": 88.3523,
        "contact_person": "Private Contact Name",
        "contact_phone": TEST_PHONE,
    }
    resp = client.post("/api/donations", json=payload, headers=auth_headers(donor_token))
    assert resp.status_code == 201
    return resp.json()["data"]


def create_request(
    client: TestClient,
    ngo_token: str,
    *,
    hours_until_needed: float = 12,
) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    payload = {
        "food_category": "cooked_meals",
        "food_type": "VEG",
        "quantity_needed": 25,
        "unit": "meals",
        "needed_by": (now + timedelta(hours=hours_until_needed)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "notes": "Hot cooked meals needed for community shelter",
    }
    resp = client.post("/api/requests", json=payload, headers=auth_headers(ngo_token))
    assert resp.status_code == 201
    return resp.json()["data"]


def assert_no_private_data(notifications: list[dict[str, object]], emails: list[str]) -> None:
    for item in notifications:
        assert set(item.keys()) == EXPECTED_NOTIFICATION_KEYS
        assert "dedupe_key" not in item
        assert str(item["created_at"]).endswith("Z")
        assert str(item["id"]).startswith("ntf-")
        msg = str(item["message"])
        assert TEST_USER_PASSWORD not in msg
        assert TEST_ADMIN_PASSWORD not in msg
        assert TEST_PHONE not in msg
        assert TEST_JWT_SECRET not in msg
        for email in emails:
            assert email not in msg


def test_unauthenticated_notification_endpoints_return_401(env):
    client, _, _ = env
    assert client.get("/api/notifications").status_code == 401
    assert client.patch("/api/notifications/read-all").status_code == 401
    assert client.patch("/api/notifications/ntf-123/read").status_code == 401


def test_match_found_ngo_only_and_no_duplicates_on_repeat(env):
    client, _, _ = env
    donor_token, donor = register_and_login(client, "d1@example.com", "donor", "Donor One")
    ngo_token, ngo = register_and_login(client, "n1@example.com", "ngo", "NGO One")

    donation = create_donation(client, donor_token, food_name="Veg Biryani Trays")
    req = create_request(client, ngo_token)

    # First recommended call creates the PENDING match -> MATCH_FOUND to NGO only.
    first = client.get("/api/matches/recommended", headers=auth_headers(ngo_token))
    assert first.status_code == 200
    assert len(first.json()["data"]) == 1

    # Second recommended call updates existing match -> must NOT duplicate MATCH_FOUND.
    second = client.get("/api/matches/recommended", headers=auth_headers(ngo_token))
    assert second.status_code == 200
    donor_call = client.get("/api/matches/recommended", headers=auth_headers(donor_token))
    assert donor_call.status_code == 200

    ngo_notifs = client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]
    donor_notifs = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]

    assert ngo_notifs["unread_count"] == 1
    assert len(ngo_notifs["notifications"]) == 1
    n = ngo_notifs["notifications"][0]
    assert n["type"] == "MATCH_FOUND"
    assert n["user_id"] == ngo["id"]
    assert n["donation_id"] == donation["id"]
    assert n["request_id"] == req["id"]
    assert n["match_id"] == first.json()["data"][0]["id"]
    assert n["is_read"] is False

    # Donor must NOT receive MATCH_FOUND.
    assert donor_notifs["unread_count"] == 0
    assert donor_notifs["notifications"] == []
    assert_no_private_data(ngo_notifs["notifications"], ["d1@example.com", "n1@example.com"])


def test_match_accept_claim_and_competing_auto_reject(env):
    client, _, _ = env
    donor_token, _ = register_and_login(client, "d2@example.com", "donor", "Donor Two")
    ngo1_token, _ = register_and_login(client, "n1@example.com", "ngo", "NGO One")
    ngo2_token, _ = register_and_login(client, "n2@example.com", "ngo", "NGO Two")

    # Scenario A: two NGOs match the same donation; NGO1 accepts -> donor gets MATCH_ACCEPTED,
    # NGO1 gets NO self-notification, NGO2 gets auto-rejected MATCH_REJECTED.
    create_donation(client, donor_token, food_name="Dal and Rice")
    create_request(client, ngo1_token)
    create_request(client, ngo2_token)

    m1 = client.get("/api/matches/recommended", headers=auth_headers(ngo1_token)).json()["data"][0]
    client.get("/api/matches/recommended", headers=auth_headers(ngo2_token))

    acc = client.patch(f"/api/matches/{m1['id']}/accept", headers=auth_headers(ngo1_token))
    assert acc.status_code == 200

    donor_notifs = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    ngo1_notifs = client.get("/api/notifications", headers=auth_headers(ngo1_token)).json()["data"]
    ngo2_notifs = client.get("/api/notifications", headers=auth_headers(ngo2_token)).json()["data"]

    donor_types = [n["type"] for n in donor_notifs["notifications"]]
    assert donor_types == ["MATCH_ACCEPTED"]

    # NGO1 only has MATCH_FOUND (no self-confirmation for Accept).
    assert [n["type"] for n in ngo1_notifs["notifications"]] == ["MATCH_FOUND"]

    # NGO2 has MATCH_FOUND and MATCH_REJECTED (competing auto-reject).
    assert {n["type"] for n in ngo2_notifs["notifications"]} == {"MATCH_FOUND", "MATCH_REJECTED"}

    # Scenario B: direct claim notifies donor only, not the claiming NGO.
    d2 = create_donation(client, donor_token, food_name="Bread Loaves")
    claim = client.post(f"/api/matches/claim/{d2['id']}", headers=auth_headers(ngo1_token))
    assert claim.status_code == 201

    donor_after = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    ngo1_after = client.get("/api/notifications", headers=auth_headers(ngo1_token)).json()["data"]
    assert donor_after["unread_count"] == 2
    assert len(ngo1_after["notifications"]) == 1  # still only earlier MATCH_FOUND
    assert_no_private_data(
        donor_after["notifications"] + ngo2_notifs["notifications"],
        ["d2@example.com", "n1@example.com", "n2@example.com"],
    )


def test_manual_reject_notifies_donor_only(env):
    client, _, _ = env
    donor_token, _ = register_and_login(client, "d3@example.com", "donor", "Donor Three")
    ngo_token, _ = register_and_login(client, "n3@example.com", "ngo", "NGO Three")

    create_donation(client, donor_token)
    create_request(client, ngo_token)
    match = client.get("/api/matches/recommended", headers=auth_headers(ngo_token)).json()["data"][0]

    rej = client.patch(f"/api/matches/{match['id']}/reject", headers=auth_headers(ngo_token))
    assert rej.status_code == 200

    donor_notifs = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    ngo_notifs = client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]

    assert [n["type"] for n in donor_notifs["notifications"]] == ["MATCH_REJECTED"]
    assert [n["type"] for n in ngo_notifs["notifications"]] == ["MATCH_FOUND"]


def test_status_changed_notifies_other_party_and_admin_notifies_both(env):
    client, _, _ = env
    donor_token, _ = register_and_login(client, "d4@example.com", "donor", "Donor Four")
    ngo_token, _ = register_and_login(client, "n4@example.com", "ngo", "NGO Four")
    admin_token = login_admin(client)

    donation = create_donation(client, donor_token)
    match = client.post(f"/api/matches/claim/{donation['id']}", headers=auth_headers(ngo_token)).json()["data"]
    match_id = match["id"]

    # NGO marks PICKED_UP -> DONOR notified, NGO not notified.
    r1 = client.post(
        f"/api/tracking/{match_id}",
        json={"status": "PICKED_UP"},
        headers=auth_headers(ngo_token),
    )
    assert r1.status_code == 200
    assert len(
        [
            n
            for n in client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]["notifications"]
            if n["type"] == "STATUS_CHANGED"
        ]
    ) == 1
    assert client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]["notifications"] == []

    # ADMIN marks IN_TRANSIT -> BOTH donor and NGO notified.
    r2 = client.post(
        f"/api/tracking/{match_id}",
        json={"status": "IN_TRANSIT"},
        headers=auth_headers(admin_token),
    )
    assert r2.status_code == 200
    assert len(
        [
            n
            for n in client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]["notifications"]
            if n["type"] == "STATUS_CHANGED"
        ]
    ) == 2
    assert len(
        [
            n
            for n in client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]["notifications"]
            if n["type"] == "STATUS_CHANGED"
        ]
    ) == 1

    # NGO marks DELIVERED -> DONOR notified (now 3 STATUS_CHANGED).
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            json={"status": "DELIVERED"},
            headers=auth_headers(ngo_token),
        ).status_code
        == 200
    )
    # DONOR marks COMPLETED -> NGO notified (now 2 STATUS_CHANGED), donor stays at 3.
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            json={"status": "COMPLETED"},
            headers=auth_headers(donor_token),
        ).status_code
        == 200
    )

    donor_status = [
        n
        for n in client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]["notifications"]
        if n["type"] == "STATUS_CHANGED"
    ]
    ngo_status = [
        n
        for n in client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]["notifications"]
        if n["type"] == "STATUS_CHANGED"
    ]
    assert len(donor_status) == 3
    assert len(ngo_status) == 2


def test_donation_cancelled_and_request_cancelled_notifications(env):
    client, _, _ = env
    donor_token, _ = register_and_login(client, "d5@example.com", "donor", "Donor Five")
    ngo_token, _ = register_and_login(client, "n5@example.com", "ngo", "NGO Five")

    # Donor cancels an ACCEPTED donation -> assigned NGO gets DONATION_CANCELLED (not STATUS_CHANGED).
    d1 = create_donation(client, donor_token, food_name="Packed Rotis")
    claim = client.post(f"/api/matches/claim/{d1['id']}", headers=auth_headers(ngo_token)).json()["data"]
    assert claim["status"] == "ACCEPTED"

    cancel_d = client.patch(f"/api/donations/{d1['id']}/cancel", headers=auth_headers(donor_token))
    assert cancel_d.status_code == 200

    ngo_after_d = client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]
    assert [n["type"] for n in ngo_after_d["notifications"]] == ["DONATION_CANCELLED"]

    # NGO cancels a request linked to an active PENDING match -> matching donor gets REQUEST_CANCELLED.
    create_donation(client, donor_token, food_name="Fresh Curd")
    req = create_request(client, ngo_token)
    rec = client.get("/api/matches/recommended", headers=auth_headers(ngo_token)).json()["data"]
    assert len(rec) == 1

    cancel_r = client.patch(f"/api/requests/{req['id']}/cancel", headers=auth_headers(ngo_token))
    assert cancel_r.status_code == 200

    donor_after_r = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    assert any(n["type"] == "REQUEST_CANCELLED" for n in donor_after_r["notifications"])
    assert_no_private_data(
        donor_after_r["notifications"] + ngo_after_d["notifications"],
        ["d5@example.com", "n5@example.com"],
    )


def test_deadline_near_on_fetch_and_no_duplicates(env):
    client, donation_repo, _ = env
    donor_token, _ = register_and_login(client, "d6@example.com", "donor", "Donor Six")
    ngo_token, _ = register_and_login(client, "n6@example.com", "ngo", "NGO Six")

    # Within 3h -> should alert donor (and assigned NGO after claim).
    near_donation = create_donation(
        client, donor_token, food_name="Expiring Soon Soup", hours_until_deadline=2
    )
    # Far (>3h) -> should NOT alert.
    create_donation(client, donor_token, food_name="Later Dinner", hours_until_deadline=8)
    # Already expired (manipulate repo directly) -> should NOT alert.
    expired_donation = create_donation(
        client, donor_token, food_name="Already Expired Milk", hours_until_deadline=1
    )
    stored_exp = donation_repo.get_by_id(expired_donation["id"])
    assert stored_exp is not None
    donation_repo.update(
        stored_exp.id,
        stored_exp.model_copy(
            update={"pickup_deadline": datetime.now(timezone.utc) - timedelta(minutes=10)}
        ),
    )

    # First fetch creates exactly 1 DEADLINE_NEAR for donor.
    first = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    assert first["unread_count"] == 1
    assert len(first["notifications"]) == 1
    assert first["notifications"][0]["type"] == "DEADLINE_NEAR"
    assert first["notifications"][0]["donation_id"] == near_donation["id"]
    assert "dedupe_key" not in first["notifications"][0]

    # Repeated fetch must NOT create duplicates.
    second = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    assert second["unread_count"] == 1
    assert len(second["notifications"]) == 1

    # Claim the expiring donation -> NGO also gets DEADLINE_NEAR once on fetch.
    assert (
        client.post(
            f"/api/matches/claim/{near_donation['id']}", headers=auth_headers(ngo_token)
        ).status_code
        == 201
    )
    ngo_first = client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]
    ngo_second = client.get("/api/notifications", headers=auth_headers(ngo_token)).json()["data"]
    assert len(ngo_first["notifications"]) == 1
    assert ngo_first["notifications"][0]["type"] == "DEADLINE_NEAR"
    assert len(ngo_second["notifications"]) == 1
    assert_no_private_data(
        second["notifications"] + ngo_second["notifications"],
        ["d6@example.com", "n6@example.com"],
    )


def test_ownership_unread_only_mark_read_and_read_all(env):
    client, _, _ = env
    donor_token, _ = register_and_login(client, "d7@example.com", "donor", "Donor Seven")
    ngo1_token, _ = register_and_login(client, "n7a@example.com", "ngo", "NGO Seven A")
    ngo2_token, _ = register_and_login(client, "n7b@example.com", "ngo", "NGO Seven B")

    d1 = create_donation(client, donor_token, food_name="Item One")
    d2 = create_donation(client, donor_token, food_name="Item Two")
    d3 = create_donation(client, donor_token, food_name="Item Three")

    # Donor receives 3 MATCH_ACCEPTED notifications; NGO1 gets 0.
    assert client.post(f"/api/matches/claim/{d1['id']}", headers=auth_headers(ngo1_token)).status_code == 201
    assert client.post(f"/api/matches/claim/{d2['id']}", headers=auth_headers(ngo1_token)).status_code == 201
    assert client.post(f"/api/matches/claim/{d3['id']}", headers=auth_headers(ngo2_token)).status_code == 201

    donor_all = client.get("/api/notifications", headers=auth_headers(donor_token)).json()["data"]
    assert donor_all["unread_count"] == 3
    first_id = donor_all["notifications"][0]["id"]

    # Non-owner cannot mark donor's notification read (403); missing returns 404.
    assert (
        client.patch(f"/api/notifications/{first_id}/read", headers=auth_headers(ngo1_token)).status_code
        == 403
    )
    assert (
        client.patch("/api/notifications/ntf-doesnotexist/read", headers=auth_headers(donor_token)).status_code
        == 404
    )

    # Mark one read as owner -> unread_count becomes 2; unread_only=true returns 2 items.
    marked = client.patch(f"/api/notifications/{first_id}/read", headers=auth_headers(donor_token))
    assert marked.status_code == 200
    assert marked.json()["data"]["is_read"] is True

    unread_only = client.get(
        "/api/notifications?unread_only=true", headers=auth_headers(donor_token)
    ).json()["data"]
    assert unread_only["unread_count"] == 2
    assert len(unread_only["notifications"]) == 2
    assert all(n["is_read"] is False for n in unread_only["notifications"])

    # Add an unread notification for NGO1 to verify read-all only affects caller.
    create_donation(client, donor_token, food_name="Item Four")
    create_request(client, ngo1_token)
    client.get("/api/matches/recommended", headers=auth_headers(ngo1_token))
    assert client.get("/api/notifications", headers=auth_headers(ngo1_token)).json()["data"]["unread_count"] == 1

    # Read-all for donor marks donor's remaining unread read without touching NGO1.
    read_all = client.patch("/api/notifications/read-all", headers=auth_headers(donor_token))
    assert read_all.status_code == 200
    assert read_all.json()["data"]["unread_count"] == 0
    assert all(n["is_read"] is True for n in read_all.json()["data"]["notifications"])
    assert (
        client.get("/api/notifications", headers=auth_headers(ngo1_token)).json()["data"]["unread_count"]
        == 1
    )
