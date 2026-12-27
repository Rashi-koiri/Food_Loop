"""Tests for Phase 5 rule-based matching, mocked PredictionService, accept/reject/claim, and concurrency."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import (
    get_donation_repository,
    get_match_repository,
    get_prediction_service,
    get_request_repository,
    get_user_repository,
)
from app.main import create_app
from app.repositories.donation_repository import InMemoryDonationRepository
from app.repositories.match_repository import InMemoryMatchRepository
from app.repositories.request_repository import InMemoryRequestRepository
from app.repositories.user_repository import InMemoryUserRepository
from app.schemas.auth import UserStatus
from app.schemas.donation import DonationStatus
from app.schemas.request import RequestStatus
from app.services.prediction_service import PlaceholderPredictionService, PredictionService

TEST_JWT_SECRET = "phase5-unit-test-only-secret-key-not-for-prod-123"
TEST_ADMIN_EMAIL = "admin-test@example.com"
TEST_ADMIN_PASSWORD = "TestAdminPassword123!"


class MockUrgencyPredictionService(PredictionService):
    """Deterministic fake PredictionService for unit tests (never touches ml/)."""

    def __init__(self, label_by_category: dict[str, str] | None = None) -> None:
        self.calls: list[dict[str, Any]] = []
        self._label_by_category = label_by_category or {}

    def predict_urgency(
        self,
        food_category: str,
        quantity: float,
        hours_until_expiry: float,
        distance_km: float,
        pickup_hour: int,
    ) -> dict[str, Any]:
        self.calls.append(
            {
                "food_category": food_category,
                "quantity": quantity,
                "hours_until_expiry": hours_until_expiry,
                "distance_km": distance_km,
                "pickup_hour": pickup_hour,
            }
        )
        label = self._label_by_category.get(food_category, "high")
        if label == "high":
            probs = {"high": 0.9, "medium": 0.07, "low": 0.03}
        elif label == "medium":
            probs = {"high": 0.15, "medium": 0.7, "low": 0.15}
        else:
            probs = {"high": 0.05, "medium": 0.15, "low": 0.8}
        return {"urgency": label, "probability": probs[label], "probabilities": probs}

    def predict_demand(self, area: str, category: str, date_range: str) -> dict[str, Any]:
        raise NotImplementedError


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


def build_env(
    prediction_service: PredictionService | None = None,
    require_verified_ngo: bool = False,
):
    app = create_app()
    user_repo = InMemoryUserRepository()
    donation_repo = InMemoryDonationRepository()
    request_repo = InMemoryRequestRepository()
    match_repo = InMemoryMatchRepository()
    settings = make_test_settings(require_verified_ngo=require_verified_ngo)
    pred = prediction_service if prediction_service is not None else PlaceholderPredictionService()

    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_donation_repository] = lambda: donation_repo
    app.dependency_overrides[get_request_repository] = lambda: request_repo
    app.dependency_overrides[get_match_repository] = lambda: match_repo
    app.dependency_overrides[get_prediction_service] = lambda: pred
    app.dependency_overrides[get_settings] = lambda: settings

    return app, user_repo, donation_repo, request_repo, match_repo, pred


@pytest.fixture
def env():
    app, user_repo, donation_repo, request_repo, match_repo, pred = build_env()
    with TestClient(app) as client:
        yield client, user_repo, donation_repo, request_repo, match_repo, pred


def register_and_login(
    client: TestClient,
    email: str,
    role: str = "NGO",
    org_name: str = "Test Org",
    latitude: float | None = 22.5535,
    longitude: float | None = 88.3523,
) -> tuple[str, dict[str, object]]:
    payload: dict[str, object] = {
        "name": "Test User",
        "email": email,
        "password": "StrongPassword123",
        "role": role,
        "phone": "+91 98765 43210",
        "address": "24 Park Street, Kolkata 700016",
        "organization_name": org_name,
    }
    if latitude is not None:
        payload["latitude"] = latitude
    if longitude is not None:
        payload["longitude"] = longitude
    assert client.post("/api/auth/register", json=payload).status_code == 201
    login = client.post("/api/auth/login", json={"email": email, "password": "StrongPassword123"})
    assert login.status_code == 200
    data = login.json()["data"]
    return data["access_token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_donation(client: TestClient, token: str, **overrides: object) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    payload: dict[str, object] = {
        "food_name": "Steamed Rice & Curry",
        "food_category": "cooked_meals",
        "description": "Fresh thermal container meals packed carefully.",
        "quantity": 30,
        "unit": "kg",
        "food_type": "veg",
        "prepared_at": (now - timedelta(hours=1)).isoformat().replace("+00:00", "Z"),
        "pickup_deadline": (now + timedelta(hours=3)).isoformat().replace("+00:00", "Z"),
        "storage_conditions": "Thermal hot box",
        "pickup_address": "24 Park Street, Kolkata 700016",
        "latitude": 22.5535,
        "longitude": 88.3523,
        "contact_person": "Ananya",
        "contact_phone": "+91 98765 43210",
    }
    payload.update(overrides)
    res = client.post("/api/donations", headers=auth_headers(token), json=payload)
    assert res.status_code == 201
    return res.json()["data"]


def create_request(client: TestClient, token: str, **overrides: object) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    payload: dict[str, object] = {
        "food_category": "cooked_meals",
        "food_type": "veg",
        "quantity_needed": 30,
        "unit": "kg",
        "needed_by": (now + timedelta(hours=5)).isoformat().replace("+00:00", "Z"),
        "notes": "Thermal hot box meals",
    }
    payload.update(overrides)
    res = client.post("/api/requests", headers=auth_headers(token), json=payload)
    assert res.status_code == 201
    return res.json()["data"]


def test_scoring_ranking_and_no_duplicate_upsert(env) -> None:
    client, _, donation_repo, _, match_repo, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR", "Donor Kitchen")
    ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO", "Asha NGO", 22.5535, 88.3523)

    best_don = create_donation(client, donor_token, food_name="Perfect Match")
    weak_don = create_donation(
        client,
        donor_token,
        food_name="Weak Match",
        food_category="bakery",
        food_type="non-veg",
        quantity=5,
        latitude=22.75,
        longitude=88.55,
    )
    create_request(client, ngo_token)

    # First recommended call creates PENDING matches; donations STAY LISTED!
    res1 = client.get("/api/matches/recommended", headers=auth_headers(ngo_token))
    assert res1.status_code == 200
    matches1 = res1.json()["data"]
    assert len(matches1) == 2
    assert matches1[0]["donation_id"] == best_don["id"]
    assert matches1[1]["donation_id"] == weak_don["id"]
    assert matches1[0]["rule_score"] > matches1[1]["rule_score"]
    # Placeholder PredictionService -> fallback cleanly to rule_score
    assert matches1[0]["ml_available"] is False
    assert matches1[0]["ml_urgency"] is None
    assert matches1[0]["ml_probability"] is None
    assert matches1[0]["ml_probabilities"] is None
    assert matches1[0]["final_score"] == matches1[0]["rule_score"]
    assert any("ML urgency unavailable" in r for r in matches1[0]["reasons"])

    # Donation must stay LISTED while matches are PENDING
    assert donation_repo.get_by_id(str(best_don["id"])).status == DonationStatus.LISTED  # type: ignore[union-attr]

    # Repeated call UPDATES existing PENDING matches (same IDs, no duplicates!)
    res2 = client.get("/api/matches/recommended", headers=auth_headers(ngo_token))
    matches2 = res2.json()["data"]
    assert len(match_repo.list_all()) == 2
    assert {m["id"] for m in matches2} == {m["id"] for m in matches1}

    # Donor also sees suitable NGO matches for their donations
    donor_res = client.get("/api/matches/recommended", headers=auth_headers(donor_token))
    assert donor_res.status_code == 200
    assert len(donor_res.json()["data"]) == 2


def test_mocked_prediction_service_blends_final_score_and_labels_source() -> None:
    mock_pred = MockUrgencyPredictionService({"cooked_meals": "high", "bakery": "low"})
    app, *_ = build_env(prediction_service=mock_pred)
    with TestClient(app) as client:
        donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
        ngo_token, _ = register_and_login(client, "ngo@example.com", "NGO")

        d_high = create_donation(client, donor_token, food_category="cooked_meals")
        d_low = create_donation(client, donor_token, food_category="bakery")
        create_request(client, ngo_token, food_category="other")  # same rule_score on category!

        matches = client.get("/api/matches/recommended", headers=auth_headers(ngo_token)).json()["data"]
        by_don = {m["donation_id"]: m for m in matches}

        m_high = by_don[d_high["id"]]
        m_low = by_don[d_low["id"]]

        assert m_high["ml_available"] is True
        assert m_high["ml_urgency"] == "high"
        assert m_high["ml_probability"] == 0.9
        assert m_high["final_score"] == round(0.75 * m_high["rule_score"] + 0.25 * 100.0, 2)
        assert any("ML-predicted urgency: high" in r for r in m_high["reasons"])

        assert m_low["ml_urgency"] == "low"
        assert m_low["final_score"] == round(0.75 * m_low["rule_score"] + 0.25 * 20.0, 2)
        assert matches[0]["donation_id"] == d_high["id"]

        # Verify PredictionService received lowercase food_category & exact 5 inputs
        assert len(mock_pred.calls) == 2
        assert mock_pred.calls[0]["food_category"] in {"cooked_meals", "bakery"}
        assert set(mock_pred.calls[0].keys()) == {
            "food_category", "quantity", "hours_until_expiry", "distance_km", "pickup_hour"
        }


def test_missing_coordinates_gives_neutral_distance_and_skips_ml() -> None:
    mock_pred = MockUrgencyPredictionService()
    app, *_ = build_env(prediction_service=mock_pred)
    with TestClient(app) as client:
        donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
        ngo_token, _ = register_and_login(
            client, "ngo-nocoords@example.com", "NGO", latitude=None, longitude=None
        )
        create_donation(client, donor_token)
        create_request(client, ngo_token)

        matches = client.get("/api/matches/recommended", headers=auth_headers(ngo_token)).json()["data"]
        assert len(matches) == 1
        m = matches[0]
        assert m["distance_km"] is None
        assert m["ml_available"] is False
        assert m["ml_urgency"] is None
        assert m["final_score"] == m["rule_score"]
        assert any("missing distance_km" in r for r in m["reasons"])
        assert len(mock_pred.calls) == 0  # ML skipped, never passed fake 0.0 km!


def test_accept_reject_duplicate_expired_and_permissions(env) -> None:
    client, _, donation_repo, request_repo, _, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
    ngo1_token, _ = register_and_login(client, "ngo1@example.com", "NGO", "NGO One")
    ngo2_token, _ = register_and_login(client, "ngo2@example.com", "NGO", "NGO Two")

    don = create_donation(client, donor_token)
    req1 = create_request(client, ngo1_token)
    req2 = create_request(client, ngo2_token)

    m1 = client.get("/api/matches/recommended", headers=auth_headers(ngo1_token)).json()["data"][0]
    m2 = client.get("/api/matches/recommended", headers=auth_headers(ngo2_token)).json()["data"][0]

    # Permissions: donor cannot accept/reject, other NGO cannot accept/reject
    assert client.patch(f"/api/matches/{m1['id']}/accept", headers=auth_headers(donor_token)).status_code == 403
    assert client.patch(f"/api/matches/{m1['id']}/reject", headers=auth_headers(donor_token)).status_code == 403
    assert client.patch(f"/api/matches/{m1['id']}/accept", headers=auth_headers(ngo2_token)).status_code == 403
    assert client.patch(f"/api/matches/{m1['id']}/reject", headers=auth_headers(ngo2_token)).status_code == 403

    # Reject m2 -> donation stays LISTED, request stays OPEN
    rej = client.patch(f"/api/matches/{m2['id']}/reject", headers=auth_headers(ngo2_token))
    assert rej.status_code == 200
    assert rej.json()["data"]["status"] == "REJECTED"
    assert donation_repo.get_by_id(str(don["id"])).status == DonationStatus.LISTED  # type: ignore[union-attr]
    assert request_repo.get_by_id(str(req2["id"])).status == RequestStatus.OPEN  # type: ignore[union-attr]

    # Accept m1 -> match ACCEPTED, donation ACCEPTED, req1 MATCHED
    acc = client.patch(f"/api/matches/{m1['id']}/accept", headers=auth_headers(ngo1_token))
    assert acc.status_code == 200
    assert acc.json()["data"]["status"] == "ACCEPTED"
    assert donation_repo.get_by_id(str(don["id"])).status == DonationStatus.ACCEPTED  # type: ignore[union-attr]
    assert request_repo.get_by_id(str(req1["id"])).status == RequestStatus.MATCHED  # type: ignore[union-attr]

    # Duplicate acceptance -> 409
    assert client.patch(f"/api/matches/{m1['id']}/accept", headers=auth_headers(ngo1_token)).status_code == 409

    # Expired donation accept -> 409
    don_exp = create_donation(client, donor_token, food_name="Expiring Soon")
    m_exp = [
        m
        for m in client.get("/api/matches/recommended", headers=auth_headers(ngo2_token)).json()["data"]
        if m["donation_id"] == don_exp["id"]
    ][0]
    stored_exp = donation_repo.get_by_id(str(don_exp["id"]))
    assert stored_exp is not None
    donation_repo.update(
        stored_exp.id,
        stored_exp.model_copy(update={"pickup_deadline": datetime.now(timezone.utc) - timedelta(minutes=10)}),
    )
    assert client.patch(f"/api/matches/{m_exp['id']}/accept", headers=auth_headers(ngo2_token)).status_code == 409


def test_direct_claim_and_concurrent_accepts(env) -> None:
    client, _, donation_repo, _, match_repo, _ = env
    donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
    ngo1_token, _ = register_and_login(client, "ngo1@example.com", "NGO", "NGO One")
    ngo2_token, _ = register_and_login(client, "ngo2@example.com", "NGO", "NGO Two")

    # Direct claim flow (request_id=None)
    don_direct = create_donation(client, donor_token, food_name="Direct Claim Item")
    claim_res = client.post(
        f"/api/matches/claim/{don_direct['id']}",
        headers=auth_headers(ngo1_token),
    )
    assert claim_res.status_code == 201
    claimed = claim_res.json()["data"]
    assert claimed["request_id"] is None
    assert claimed["status"] == "ACCEPTED"
    assert donation_repo.get_by_id(str(don_direct["id"])).status == DonationStatus.ACCEPTED  # type: ignore[union-attr]
    # Second direct claim -> 409
    assert client.post(f"/api/matches/claim/{don_direct['id']}", headers=auth_headers(ngo2_token)).status_code == 409

    # Concurrent accepts on competing PENDING matches -> exactly one 200 and one 409!
    don_race = create_donation(client, donor_token, food_name="Race Item")
    create_request(client, ngo1_token)
    create_request(client, ngo2_token)
    m1 = [
        m
        for m in client.get("/api/matches/recommended", headers=auth_headers(ngo1_token)).json()["data"]
        if m["donation_id"] == don_race["id"]
    ][0]
    m2 = [
        m
        for m in client.get("/api/matches/recommended", headers=auth_headers(ngo2_token)).json()["data"]
        if m["donation_id"] == don_race["id"]
    ][0]

    def accept_call(match_id: str, token: str) -> int:
        return client.patch(f"/api/matches/{match_id}/accept", headers=auth_headers(token)).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(accept_call, m1["id"], ngo1_token)
        f2 = pool.submit(accept_call, m2["id"], ngo2_token)
        statuses = sorted([f1.result(), f2.result()])

    assert statuses == [200, 409]
    race_matches = match_repo.list_by_donation(str(don_race["id"]))
    assert sorted(m.status.value for m in race_matches) == ["ACCEPTED", "REJECTED"]


def test_require_verified_ngo_blocks_accept_and_claim() -> None:
    app, user_repo, *_ = build_env(require_verified_ngo=True)
    with TestClient(app) as client:
        donor_token, _ = register_and_login(client, "donor@example.com", "DONOR")
        ngo_token, ngo_user = register_and_login(client, "unverified@ngo.com", "NGO")
        don = create_donation(client, donor_token)

        # Direct claim blocked when REQUIRE_VERIFIED_NGO=true
        assert client.post(f"/api/matches/claim/{don['id']}", headers=auth_headers(ngo_token)).status_code == 403

        # Verify NGO -> now claim succeeds (201)
        stored = user_repo.get_by_id(str(ngo_user["id"]))
        assert stored is not None
        user_repo.update(stored.id, stored.model_copy(update={"verified": True, "status": UserStatus.ACTIVE}))
        assert client.post(f"/api/matches/claim/{don['id']}", headers=auth_headers(ngo_token)).status_code == 201
