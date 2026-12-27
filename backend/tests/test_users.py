"""Tests for Phase 2 user profile APIs (GET /api/users/me and PUT /api/users/me)."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import get_user_repository
from app.main import create_app
from app.repositories.user_repository import InMemoryUserRepository

TEST_JWT_SECRET = "phase2-unit-test-only-secret-key-not-for-prod-123"


def make_test_settings() -> Settings:
    return Settings(
        _env_file=None,  # type: ignore[call-arg]
        jwt_secret_key=TEST_JWT_SECRET,
        jwt_algorithm="HS256",
        jwt_access_token_expire_minutes=30,
        admin_name="Test Admin",
        admin_email="admin-test@example.com",
        admin_password="TestAdminPassword123!",
    )


DONOR_DATA = {
    "name": "Ananya Chatterjee",
    "email": "ananya@example.com",
    "password": "StrongPassword123",
    "role": "DONOR",
    "phone": "+91 98765 43210",
    "address": "24 Park Street, Kolkata 700016",
}

NGO_DATA = {
    "name": "Rohan Sen",
    "email": "rohan@ngo.example.com",
    "password": "StrongPassword123",
    "role": "NGO",
    "phone": "9820111223",
    "address": "18 Gariahat Road, Kolkata 700019",
    "organization_name": "Asha Annadaan Foundation",
    "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
    "registration_number": "NGO-WB-2021-4892",
    "latitude": 22.528,
    "longitude": 88.3659,
}


@pytest.fixture
def client():
    app = create_app()
    repo = InMemoryUserRepository()
    settings = make_test_settings()
    app.dependency_overrides[get_user_repository] = lambda: repo
    app.dependency_overrides[get_settings] = lambda: settings
    with TestClient(app) as test_client:
        yield test_client


def register_and_login(client: TestClient, payload: dict[str, object]) -> tuple[str, dict[str, object]]:
    reg = client.post("/api/auth/register", json=payload)
    assert reg.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert login.status_code == 200
    data = login.json()["data"]
    return data["access_token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_get_and_put_users_me_require_auth(client: TestClient) -> None:
    assert client.get("/api/users/me").status_code == 401
    assert client.put("/api/users/me", json={"name": "Updated Name"}).status_code == 401
    assert (
        client.get("/api/users/me", headers=auth_headers("invalid.token.value")).status_code == 401
    )


def test_get_users_me_returns_profile_without_password(client: TestClient) -> None:
    token, user = register_and_login(client, DONOR_DATA)
    res = client.get("/api/users/me", headers=auth_headers(token))
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["id"] == user["id"]
    assert body["data"]["email"] == DONOR_DATA["email"]
    assert body["data"]["role"] == "DONOR"
    assert "password" not in body["data"]
    assert "password_hash" not in body["data"]


def test_put_users_me_partial_update_preserves_other_fields(client: TestClient) -> None:
    token, _ = register_and_login(client, DONOR_DATA)
    res = client.put(
        "/api/users/me",
        headers=auth_headers(token),
        json={"name": "Ananya C.", "phone": "9999988888"},
    )
    assert res.status_code == 200
    updated = res.json()["data"]
    assert updated["name"] == "Ananya C."
    assert updated["phone"] == "9999988888"
    assert updated["address"] == DONOR_DATA["address"]
    assert updated["email"] == DONOR_DATA["email"]
    assert updated["role"] == "DONOR"

    # Verify update persisted on GET
    get_res = client.get("/api/users/me", headers=auth_headers(token))
    assert get_res.json()["data"]["name"] == "Ananya C."


def test_put_users_me_updates_all_editable_fields_and_clears_nullable(client: TestClient) -> None:
    token, _ = register_and_login(client, DONOR_DATA)
    payload = {
        "name": "Ananya Kitchen Lead",
        "phone": "+91 90000 11111",
        "address": "100 Elgin Road, Kolkata 700020",
        "organization_name": "Saffron Courtyard",
        "organization_address": "100 Elgin Road, Office 2",
        "registration_number": "FSSAI-123456",
        "latitude": 22.5419,
        "longitude": 88.3526,
    }
    res = client.put("/api/users/me", headers=auth_headers(token), json=payload)
    assert res.status_code == 200
    data = res.json()["data"]
    for key, expected in payload.items():
        assert data[key] == expected

    # Donor can clear optional fields (including organization_name and coords)
    clear_res = client.put(
        "/api/users/me",
        headers=auth_headers(token),
        json={"organization_name": "", "latitude": None, "longitude": None},
    )
    assert clear_res.status_code == 200
    cleared = clear_res.json()["data"]
    assert cleared["organization_name"] is None
    assert cleared["latitude"] is None
    assert cleared["longitude"] is None


def test_put_users_me_ngo_cannot_clear_organization_name(client: TestClient) -> None:
    token, _ = register_and_login(client, NGO_DATA)
    for bad_val in ("", "   ", None):
        res = client.put(
            "/api/users/me",
            headers=auth_headers(token),
            json={"organization_name": bad_val},
        )
        assert res.status_code == 422
        assert any(err["field"] == "organization_name" for err in res.json()["errors"])


def test_put_users_me_email_rule(client: TestClient) -> None:
    token, _ = register_and_login(client, DONOR_DATA)

    # Same email (different case) -> ignored, 200 OK
    same_res = client.put(
        "/api/users/me",
        headers=auth_headers(token),
        json={"email": "ANANYA@EXAMPLE.COM", "name": "Ananya Updated"},
    )
    assert same_res.status_code == 200
    assert same_res.json()["data"]["email"] == DONOR_DATA["email"]
    assert same_res.json()["data"]["name"] == "Ananya Updated"

    # Different email -> 422 "Email cannot be changed"
    diff_res = client.put(
        "/api/users/me",
        headers=auth_headers(token),
        json={"email": "other@example.com"},
    )
    assert diff_res.status_code == 422
    assert diff_res.json()["message"] == "Email cannot be changed"
    assert any(err["field"] == "email" for err in diff_res.json()["errors"])

    # Explicit null email -> 422 "Email cannot be changed"
    null_res = client.put("/api/users/me", headers=auth_headers(token), json={"email": None})
    assert null_res.status_code == 422
    assert null_res.json()["message"] == "Email cannot be changed"


@pytest.mark.parametrize(
    "forbidden_field,forbidden_value",
    [
        ("id", "usr-hacked"),
        ("role", "ADMIN"),
        ("verified", True),
        ("status", "ACTIVE"),
        ("created_at", "2020-01-01T00:00:00Z"),
        ("password", "NewPassword123"),
        ("password_hash", "$argon2id$fake"),
        ("city", "Kolkata"),
        ("area", "Park Street"),
        ("unknown_extra_field", "nope"),
    ],
)
def test_put_users_me_rejects_forbidden_and_unknown_fields(
    client: TestClient,
    forbidden_field: str,
    forbidden_value: object,
) -> None:
    token, _ = register_and_login(client, NGO_DATA)
    res = client.put(
        "/api/users/me",
        headers=auth_headers(token),
        json={forbidden_field: forbidden_value},
    )
    assert res.status_code == 422
    body = res.json()
    assert body["success"] is False
    assert any(err["field"] == forbidden_field for err in body["errors"])


def test_put_users_me_rejects_invalid_and_null_required_values(client: TestClient) -> None:
    token, _ = register_and_login(client, DONOR_DATA)
    assert client.put("/api/users/me", headers=auth_headers(token), json={"name": None}).status_code == 422
    assert client.put("/api/users/me", headers=auth_headers(token), json={"phone": "123"}).status_code == 422
    assert client.put("/api/users/me", headers=auth_headers(token), json={"address": "abc"}).status_code == 422
    assert client.put("/api/users/me", headers=auth_headers(token), json={"latitude": 91}).status_code == 422
    assert client.put("/api/users/me", headers=auth_headers(token), json={"longitude": -181}).status_code == 422
