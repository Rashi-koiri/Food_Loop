"""Password hashing (Argon2) and JWT creation/verification helpers."""

from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from pwdlib import PasswordHash

from app.core.config import settings
from app.core.exceptions import AppException, UnauthorizedException

# Uses Argon2 via pwdlib[argon2] for secure one-way password hashing.
password_hasher = PasswordHash.recommended()


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password using Argon2."""
    return password_hasher.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against an Argon2 hash."""
    if not plain_password or not hashed_password:
        return False
    return password_hasher.verify(plain_password, hashed_password)


def _get_jwt_secret(secret_key: str | None = None) -> str:
    """Return the JWT signing secret, refusing to run with an empty secret."""
    secret = secret_key if secret_key is not None else settings.jwt_secret_key
    if not secret:
        raise AppException(
            message="JWT secret key is not configured. Please set JWT_SECRET_KEY in backend/.env.",
            status_code=500,
            errors=["JWT_SECRET_KEY is missing from environment configuration."],
        )
    return secret


def create_access_token(
    user_id: str,
    role: str,
    secret_key: str | None = None,
    algorithm: str | None = None,
    expires_minutes: int | None = None,
) -> str:
    """Create a signed JWT access token containing user id, role, and expiry."""
    secret = _get_jwt_secret(secret_key)
    alg = algorithm or settings.jwt_algorithm
    ttl_minutes = (
        expires_minutes
        if expires_minutes is not None
        else settings.jwt_access_token_expire_minutes
    )

    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=ttl_minutes)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "role": str(role),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, secret, algorithm=alg)


def decode_access_token(
    token: str,
    secret_key: str | None = None,
    algorithm: str | None = None,
) -> dict[str, Any]:
    """Decode and validate a JWT access token.

    Raises UnauthorizedException for expired, malformed, or incomplete tokens.
    """
    secret = _get_jwt_secret(secret_key)
    alg = algorithm or settings.jwt_algorithm

    try:
        payload = jwt.decode(token, secret, algorithms=[alg])
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedException("Token has expired. Please log in again.") from exc
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedException("Invalid authentication token.") from exc

    if not payload.get("sub") or not payload.get("role"):
        raise UnauthorizedException("Invalid authentication token payload.")

    return payload
