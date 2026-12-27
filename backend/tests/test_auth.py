"""Tests for Phase 1 authentication, JWT handling, role checks, and admin seeding."""

import jwt
import pytest
from fastapi import Depends
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.dependencies import get_user_repository, require_role
from app.core.security import create_access_token
from app.main import create_app
from app.repositories.user_repository import InMemoryUserRepository
from app.schemas.auth import UserResponse, UserRole

TEST_JWT_SECRET = "unit-test-only-secret-key-not-used-in-prod-123456"
TEST_ADMIN_EMAIL = "test-admin@example.com"
TEST_ADMIN_PASSWORD = "TestAdminPassword123!"


def make_test_settings(**overrides: object) -> Settings:
    """Create isolated test settings (never reads or exposes the real .env)."""
    defaults: dict[str, object] = {
        "jwt_secret_key": TEST_JWT_SECRET,
        "jwt_algorithm": "HS256",
        "jwt_access_token_expire_minutes": 30,
        "admin_name": "Test Admin",
        "admin_email": TEST_ADMIN_EMAIL,
        "admin_password": TEST_ADMIN_PASSWORD,
    }
    defaults.update(overrides)
    return Settings(_env_file=None, **defaults)  # type: ignore[call-arg]


@pytest.fixture
def test_env():
    """Fresh app, user repository, and settings for each test."""
    app = create_app()
    repo = InMemoryUserRepository()
    test_settings = make_test_settings()

    app.dependency_overrides[get_user_repository] = lambda: repo
    app.dependency_overrides[get_settings] = lambda: test_settings

    @app.get("/api/_test/admin-only")
    def admin_only_route(
        current_user: UserResponse = Depends(require_role(UserRole.ADMIN)),
    ) -> dict[str, str]:
        return {"role": current_user.role.value, "email": current_user.email}

    with TestClient(app) as client:
        yield client, repo, test_settings


DONOR_PAYLOAD = {
    "name": "Ananya Chatterjee",
    "email": "ananya@example.com",
    "password": "StrongPassword123",
    "role": "donor",  # lowercase intentionally to test case-insensitive handling
    "phone": "+91 98765 43210",
    "address": "24 Park Street, Kolkata 700016",
}

NGO_PAYLOAD = {
    "name": "Rohan Sen",
    "email": "rohan@ngo.example.com",
    "password": "StrongPassword123",
    "role": "ngo",
    "phone": "9820111223",
    "address": "18 Gariahat Road, Kolkata 700019",
    "organization_name": "Asha Annadaan Foundation",
    "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
    "registration_number": "NGO-WB-2021-4892",
    "latitude": 22.528,
    "longitude": 88.3659,
}


def test_register_donor_success_and_no_password_returned(test_env) -> None:
    client, repo, _ = test_env
    response = client.post("/api/auth/register", json=DONOR_PAYLOAD)
    assert response.status_code == 201

    body = response.json()
    assert body["success"] is True
    user = body["data"]
    assert user["role"] == "DONOR"
    assert user["verified"] is True
    assert user["status"] == "ACTIVE"
    assert user["latitude"] is None
    assert user["longitude"] is None
    assert "created_at" in user
    assert "password" not in user
    assert "password_hash" not in user

    stored = repo.get_by_email(DONOR_PAYLOAD["email"])
    assert stored is not None
    assert stored.password_hash != DONOR_PAYLOAD["password"]
    assert stored.password_hash.startswith("$argon2")


def test_register_ngo_starts_unverified_with_optional_fields(test_env) -> None:
    client, _, _ = test_env
    response = client.post("/api/auth/register", json=NGO_PAYLOAD)
    assert response.status_code == 201

    user = response.json()["data"]
    assert user["role"] == "NGO"
    assert user["verified"] is False
    assert user["status"] == "PENDING_VERIFICATION"
    assert user["organization_name"] == "Asha Annadaan Foundation"
    assert user["registration_number"] == "NGO-WB-2021-4892"
    assert user["latitude"] == 22.528
    assert user["longitude"] == 88.3659


def test_register_ngo_requires_organization_name(test_env) -> None:
    client, _, _ = test_env
    payload = {k: v for k, v in NGO_PAYLOAD.items() if k != "organization_name"}
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 422
    assert response.json()["success"] is False


def test_register_blocks_admin_role(test_env) -> None:
    client, _, _ = test_env
    payload = {**DONOR_PAYLOAD, "email": "sneaky@example.com", "role": "admin"}
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 422
    body = response.json()
    assert body["success"] is False
    assert any("ADMIN" in err["message"] for err in body["errors"])


def test_register_duplicate_email_returns_409(test_env) -> None:
    client, _, _ = test_env
    assert client.post("/api/auth/register", json=DONOR_PAYLOAD).status_code == 201

    dup_payload = {**DONOR_PAYLOAD, "email": "ANANYA@EXAMPLE.COM"}
    response = client.post("/api/auth/register", json=dup_payload)
    assert response.status_code == 409
    assert response.json()["success"] is False


def test_register_short_password_and_invalid_coords_return_422(test_env) -> None:
    client, _, _ = test_env
    short_pw = {**DONOR_PAYLOAD, "password": "short"}
    assert client.post("/api/auth/register", json=short_pw).status_code == 422

    bad_lat = {**DONOR_PAYLOAD, "email": "lat@example.com", "latitude": 95.0}
    assert client.post("/api/auth/register", json=bad_lat).status_code == 422

    bad_lng = {**DONOR_PAYLOAD, "email": "lng@example.com", "longitude": -190.0}
    assert client.post("/api/auth/register", json=bad_lng).status_code == 422


def test_register_missing_fields_returns_422(test_env) -> None:
    client, _, _ = test_env
    response = client.post("/api/auth/register", json={"email": "only@example.com"})
    assert response.status_code == 422
    body = response.json()
    assert body["success"] is False
    missing_fields = {err["field"] for err in body["errors"]}
    assert {"name", "password", "role", "phone", "address"}.issubset(missing_fields)


def test_login_success_returns_jwt_and_user_without_password(test_env) -> None:
    client, _, test_settings = test_env
    reg = client.post("/api/auth/register", json=DONOR_PAYLOAD)
    created_user = reg.json()["data"]

    response = client.post(
        "/api/auth/login",
        json={"email": DONOR_PAYLOAD["email"], "password": DONOR_PAYLOAD["password"]},
    )
    assert response.status_code == 200

    body = response.json()
    assert body["success"] is True
    data = body["data"]
    assert data["token_type"] == "bearer"
    assert "password" not in data["user"]
    assert "password_hash" not in data["user"]
    assert data["user"]["id"] == created_user["id"]
    assert data["user"]["role"] == "DONOR"

    decoded = jwt.decode(
        data["access_token"],
        test_settings.jwt_secret_key,
        algorithms=[test_settings.jwt_algorithm],
    )
    assert decoded["sub"] == created_user["id"]
    assert decoded["role"] == "DONOR"
    assert decoded["exp"] - decoded["iat"] == test_settings.jwt_access_token_expire_minutes * 60


def test_login_wrong_password_unknown_email_and_no_min_length(test_env) -> None:
    client, _, _ = test_env
    client.post("/api/auth/register", json=DONOR_PAYLOAD)

    # Wrong password (normal length)
    wrong = client.post(
        "/api/auth/login",
        json={"email": DONOR_PAYLOAD["email"], "password": "WrongPassword999"},
    )
    assert wrong.status_code == 401
    assert wrong.json()["success"] is False

    # Short password should return 401 (NO minimum length rule on login!)
    short = client.post(
        "/api/auth/login",
        json={"email": DONOR_PAYLOAD["email"], "password": "12"},
    )
    assert short.status_code == 401

    # Unknown email
    unknown = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "AnyPassword123"},
    )
    assert unknown.status_code == 401


def test_protected_route_with_valid_missing_invalid_and_expired_token(test_env) -> None:
    client, _, test_settings = test_env
    reg = client.post("/api/auth/register", json=DONOR_PAYLOAD)
    user_id = reg.json()["data"]["id"]

    # Missing token -> 401
    assert client.get("/api/auth/me").status_code == 401

    # Invalid token -> 401
    invalid_res = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer not-a-real-jwt"},
    )
    assert invalid_res.status_code == 401

    # Expired token -> 401
    expired_token = create_access_token(
        user_id=user_id,
        role="DONOR",
        secret_key=test_settings.jwt_secret_key,
        algorithm=test_settings.jwt_algorithm,
        expires_minutes=-5,
    )
    expired_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert expired_res.status_code == 401
    assert "expired" in expired_res.json()["message"].lower()

    # Valid token -> 200
    login_res = client.post(
        "/api/auth/login",
        json={"email": DONOR_PAYLOAD["email"], "password": DONOR_PAYLOAD["password"]},
    )
    token = login_res.json()["data"]["access_token"]
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["data"]["email"] == DONOR_PAYLOAD["email"]


def test_admin_seeded_on_startup_and_role_enforcement(test_env) -> None:
    client, repo, _ = test_env
    admin = repo.get_by_email(TEST_ADMIN_EMAIL)
    assert admin is not None
    assert admin.role == UserRole.ADMIN
    assert admin.verified is True

    # Log in as seeded admin -> allowed on admin-only route
    admin_login = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["data"]["access_token"]
    assert (
        client.get(
            "/api/_test/admin-only",
            headers={"Authorization": f"Bearer {admin_token}"},
        ).status_code
        == 200
    )

    # Log in as donor -> forbidden (403) on admin-only route
    client.post("/api/auth/register", json=DONOR_PAYLOAD)
    donor_login = client.post(
        "/api/auth/login",
        json={"email": DONOR_PAYLOAD["email"], "password": DONOR_PAYLOAD["password"]},
    )
    donor_token = donor_login.json()["data"]["access_token"]
    forbidden_res = client.get(
        "/api/_test/admin-only",
        headers={"Authorization": f"Bearer {donor_token}"},
    )
    assert forbidden_res.status_code == 403
    assert forbidden_res.json()["success"] is False
