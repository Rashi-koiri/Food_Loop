"""Tests for Phase 6 donation tracking, single transitions table, permissions, and cancel sync."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import (
    get_donation_repository,
    get_match_repository,
    get_prediction_service,
    get_request_repository,
    get_tracking_repository,
    get_user_repository,
)
from app.main import create_app
from app.repositories.donation_repository import InMemoryDonationRepository
from app.repositories.match_repository import InMemoryMatchRepository
from app.repositories.request_repository import InMemoryRequestRepository
from app.repositories.tracking_repository import InMemoryTrackingRepository
from app.repositories.user_repository import InMemoryUserRepository
from app.schemas.donation import DonationStatus
from app.schemas.match import MatchStatus
from app.schemas.request import RequestStatus
from app.services.prediction_service import PlaceholderPredictionService

TEST_JWT_SECRET = "phase6-unit-test-only-secret-key-not-for-prod-123"
TEST_ADMIN_EMAIL = "admin-test@example.com"
TEST_ADMIN_PASSWORD = "TestAdminPassword123!"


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
    settings = make_test_settings()

    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_donation_repository] = lambda: donation_repo
    app.dependency_overrides[get_request_repository] = lambda: request_repo
    app.dependency_overrides[get_match_repository] = lambda: match_repo
    app.dependency_overrides[get_tracking_repository] = lambda: tracking_repo
    app.dependency_overrides[get_prediction_service] = lambda: PlaceholderPredictionService()
    app.dependency_overrides[get_settings] = lambda: settings

    with TestClient(app) as client:
        yield client, user_repo, donation_repo, request_repo, match_repo, tracking_repo


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register_and_login(
    client: TestClient, email: str, role: str, org_name: str = "Test Org"
) -> tuple[str, dict[str, object]]:
    payload = {
        "name": org_name,
        "email": email,
        "password": "StrongPassword123",
        "role": role,
        "phone": "+91 98765 43210",
        "address": "24 Park Street, Kolkata 700016",
        "organization_name": org_name,
        "latitude": 22.5535,
        "longitude": 88.3523,
    }
    assert client.post("/api/auth/register", json=payload).status_code == 201
    login = client.post("/api/auth/login", json={"email": email, "password": "StrongPassword123"})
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


def setup_accepted_match(
    client: TestClient,
    donor_token: str,
    ngo_token: str,
    with_request: bool = True,
) -> tuple[str, str, str | None]:
    now = datetime.now(timezone.utc)
    don = client.post(
        "/api/donations",
        headers=auth_headers(donor_token),
        json={
            "food_name": "Rice & Curry",
            "food_category": "cooked_meals",
            "description": "Fresh buffet meals in thermal boxes.",
            "quantity": 30,
            "unit": "kg",
            "food_type": "veg",
            "prepared_at": (now - timedelta(hours=1)).isoformat().replace("+00:00", "Z"),
            "pickup_deadline": (now + timedelta(hours=5)).isoformat().replace("+00:00", "Z"),
            "pickup_address": "24 Park Street, Kolkata 700016",
            "latitude": 22.5535,
            "longitude": 88.3523,
            "contact_person": "Ananya",
            "contact_phone": "+91 98765 43210",
        },
    ).json()["data"]

    if with_request:
        req = client.post(
            "/api/requests",
            headers=auth_headers(ngo_token),
            json={
                "food_category": "cooked_meals",
                "food_type": "veg",
                "quantity_needed": 30,
                "unit": "kg",
                "needed_by": (now + timedelta(hours=6)).isoformat().replace("+00:00", "Z"),
            },
        ).json()["data"]
        matches = client.get("/api/matches/recommended", headers=auth_headers(ngo_token)).json()["data"]
        match_id = [m["id"] for m in matches if m["donation_id"] == don["id"] and m["request_id"] == req["id"]][0]
        acc = client.patch(f"/api/matches/{match_id}/accept", headers=auth_headers(ngo_token))
        assert acc.status_code == 200
        return match_id, don["id"], req["id"]

    claimed = client.post(f"/api/matches/claim/{don['id']}", headers=auth_headers(ngo_token))
    assert claimed.status_code == 201
    return claimed.json()["data"]["id"], don["id"], None


def test_full_valid_lifecycle_and_history(env) -> None:
    client, _, donation_repo, request_repo, match_repo, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR", "Donor Kitchen")
    ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO", "Asha NGO")
    match_id, don_id, req_id = setup_accepted_match(client, donor_token, ngo_token)

    # Initial ACCEPTED entry recorded automatically
    init = client.get(f"/api/tracking/{match_id}", headers=auth_headers(donor_token))
    assert init.status_code == 200
    assert init.json()["data"]["current_status"] == "ACCEPTED"
    assert init.json()["data"]["donation_status"] == "ACCEPTED"
    assert init.json()["data"]["allowed_next_statuses"] == ["PICKED_UP", "CANCELLED"]
    assert len(init.json()["data"]["history"]) == 1
    assert init.json()["data"]["history"][0]["timestamp"].endswith("Z")

    # ACCEPTED -> PICKED_UP -> IN_TRANSIT -> DELIVERED -> COMPLETED
    for next_status, note, token in [
        ("picked_up", "Collected food", ngo_token),
        ("IN_TRANSIT", "On the way", ngo_token),
        ("DELIVERED", "Arrived at shelter", ngo_token),
        ("COMPLETED", "Confirmed by donor", donor_token),
    ]:
        res = client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(token),
            json={"status": next_status, "note": note},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["current_status"] == next_status.upper()
        assert data["donation_status"] == next_status.upper()
        assert donation_repo.get_by_id(don_id).status.value == next_status.upper()  # type: ignore[union-attr]
        # match.status stays ACCEPTED throughout delivery!
        assert match_repo.get_by_id(match_id).status == MatchStatus.ACCEPTED  # type: ignore[union-attr]

    # Linked request becomes FULFILLED when COMPLETED
    assert req_id is not None
    assert request_repo.get_by_id(req_id).status == RequestStatus.FULFILLED  # type: ignore[union-attr]
    final_history = client.get(f"/api/tracking/{match_id}", headers=auth_headers(ngo_token)).json()["data"]["history"]
    assert [h["to_status"] for h in final_history] == [
        "ACCEPTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "COMPLETED"
    ]

    # Terminal state COMPLETED blocks any further change (409)
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(ngo_token),
            json={"status": "DELIVERED"},
        ).status_code
        == 409
    )


@pytest.mark.parametrize(
    "setup_steps,bad_target",
    [
        # Invalid jumps forward
        ([], "IN_TRANSIT"),
        ([], "DELIVERED"),
        ([], "COMPLETED"),
        (["PICKED_UP"], "DELIVERED"),
        (["PICKED_UP"], "COMPLETED"),
        (["PICKED_UP", "IN_TRANSIT"], "COMPLETED"),
        # Cancel blocked after PICKED_UP
        (["PICKED_UP"], "CANCELLED"),
        (["PICKED_UP", "IN_TRANSIT"], "CANCELLED"),
        (["PICKED_UP", "IN_TRANSIT", "DELIVERED"], "CANCELLED"),
        # Backwards moves
        (["PICKED_UP"], "ACCEPTED"),
        (["PICKED_UP", "IN_TRANSIT"], "PICKED_UP"),
        (["PICKED_UP", "IN_TRANSIT"], "ACCEPTED"),
        (["PICKED_UP", "IN_TRANSIT", "DELIVERED"], "IN_TRANSIT"),
        (["PICKED_UP", "IN_TRANSIT", "DELIVERED"], "PICKED_UP"),
        (["PICKED_UP", "IN_TRANSIT", "DELIVERED"], "ACCEPTED"),
    ],
)
def test_invalid_jumps_backwards_and_post_pickup_cancel_return_409(
    env, setup_steps: list[str], bad_target: str
) -> None:
    client, *_ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
    ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO")
    match_id, _, _ = setup_accepted_match(client, donor_token, ngo_token, with_request=False)

    for step in setup_steps:
        assert (
            client.post(
                f"/api/tracking/{match_id}",
                headers=auth_headers(ngo_token),
                json={"status": step},
            ).status_code
            == 200
        )

    bad_res = client.post(
        f"/api/tracking/{match_id}",
        headers=auth_headers(ngo_token),
        json={"status": bad_target},
    )
    assert bad_res.status_code == 409


def test_permissions_unknown_status_and_non_trackable_match(env) -> None:
    client, _, _, _, match_repo, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
    ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO")
    stranger_token, _ = register_and_login(client, "stranger@example.com", "NGO", "Stranger NGO")
    admin_token = login_admin(client)

    match_id, _, _ = setup_accepted_match(client, donor_token, ngo_token)

    # Unauthenticated -> 401, missing -> 404, non-participant -> 403
    assert client.get(f"/api/tracking/{match_id}").status_code == 401
    assert client.get("/api/tracking/mat-missing", headers=auth_headers(admin_token)).status_code == 404
    assert client.get(f"/api/tracking/{match_id}", headers=auth_headers(stranger_token)).status_code == 403
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(stranger_token),
            json={"status": "PICKED_UP"},
        ).status_code
        == 403
    )

    # Unknown status value -> 422
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(ngo_token),
            json={"status": "TELEPORTED"},
        ).status_code
        == 422
    )

    # Donor CANNOT mark PICKED_UP, IN_TRANSIT, or DELIVERED (403)
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(donor_token),
            json={"status": "PICKED_UP"},
        ).status_code
        == 403
    )

    # Admin CAN view and advance steps (200)
    assert client.get(f"/api/tracking/{match_id}", headers=auth_headers(admin_token)).status_code == 200
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(admin_token),
            json={"status": "PICKED_UP"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(donor_token),
            json={"status": "IN_TRANSIT"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(admin_token),
            json={"status": "IN_TRANSIT"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/tracking/{match_id}",
            headers=auth_headers(donor_token),
            json={"status": "DELIVERED"},
        ).status_code
        == 403
    )

    # Non-trackable PENDING match -> 409
    pending = match_repo.get_by_id(match_id)
    assert pending is not None
    match_repo.create(pending.model_copy(update={"id": "mat-pending-test", "status": MatchStatus.PENDING}))
    assert client.get("/api/tracking/mat-pending-test", headers=auth_headers(admin_token)).status_code == 409


def test_ngo_vs_donor_cancel_at_accepted_and_phase3_cancel_sync(env) -> None:
    client, _, donation_repo, request_repo, match_repo, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
    ngo1_token, _ = register_and_login(client, "ngo1@example.com", "NGO", "NGO One")
    ngo2_token, _ = register_and_login(client, "ngo2@example.com", "NGO", "NGO Two")

    # 1. NGO cancels at ACCEPTED -> match CANCELLED, request OPEN, donation returns to LISTED!
    m1, d1, r1 = setup_accepted_match(client, donor_token, ngo1_token)
    ngo_cancel = client.post(
        f"/api/tracking/{m1}",
        headers=auth_headers(ngo1_token),
        json={"status": "CANCELLED", "note": "Van broke down"},
    )
    assert ngo_cancel.status_code == 200
    assert ngo_cancel.json()["data"]["current_status"] == "CANCELLED"
    assert ngo_cancel.json()["data"]["donation_status"] == "LISTED"
    assert match_repo.get_by_id(m1).status == MatchStatus.CANCELLED  # type: ignore[union-attr]
    assert request_repo.get_by_id(str(r1)).status == RequestStatus.OPEN  # type: ignore[union-attr]
    assert donation_repo.get_by_id(d1).status == DonationStatus.LISTED  # type: ignore[union-attr]

    # Terminal CANCELLED state blocks further changes (409)
    assert (
        client.post(f"/api/tracking/{m1}", headers=auth_headers(ngo1_token), json={"status": "PICKED_UP"}).status_code
        == 409
    )

    # Another NGO can immediately claim the freed LISTED donation!
    reclaim = client.post(f"/api/matches/claim/{d1}", headers=auth_headers(ngo2_token))
    assert reclaim.status_code == 201
    m_reclaimed = reclaim.json()["data"]["id"]

    # 2. Donor cancels at ACCEPTED via Phase 3 PATCH /api/donations/{id}/cancel -> syncs match + history!
    phase3_cancel = client.patch(f"/api/donations/{d1}/cancel", headers=auth_headers(donor_token))
    assert phase3_cancel.status_code == 200
    assert phase3_cancel.json()["data"]["status"] == "CANCELLED"
    assert match_repo.get_by_id(m_reclaimed).status == MatchStatus.CANCELLED  # type: ignore[union-attr]
    trk = client.get(f"/api/tracking/{m_reclaimed}", headers=auth_headers(donor_token)).json()["data"]
    assert trk["current_status"] == "CANCELLED"
    assert trk["history"][-1]["to_status"] == "CANCELLED"
    assert trk["history"][-1]["changed_by_role"] == "DONOR"

    # 3. Donor cancels at ACCEPTED via POST /api/tracking/{match_id} -> donation CANCELLED, request OPEN
    m3, d3, r3 = setup_accepted_match(client, donor_token, ngo1_token)
    donor_trk_cancel = client.post(
        f"/api/tracking/{m3}",
        headers=auth_headers(donor_token),
        json={"status": "CANCELLED", "note": "Food no longer safe"},
    )
    assert donor_trk_cancel.status_code == 200
    assert donor_trk_cancel.json()["data"]["donation_status"] == "CANCELLED"
    assert match_repo.get_by_id(m3).status == MatchStatus.CANCELLED  # type: ignore[union-attr]
    assert request_repo.get_by_id(str(r3)).status == RequestStatus.OPEN  # type: ignore[union-attr]

    # 4. Phase 3 cancel MUST stay blocked (409) after PICKED_UP!
    m4, d4, _ = setup_accepted_match(client, donor_token, ngo1_token, with_request=False)
    assert (
        client.post(f"/api/tracking/{m4}", headers=auth_headers(ngo1_token), json={"status": "PICKED_UP"}).status_code
        == 200
    )
    assert client.patch(f"/api/donations/{d4}/cancel", headers=auth_headers(donor_token)).status_code == 409
