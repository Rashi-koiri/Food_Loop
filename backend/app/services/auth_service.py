"""Authentication business rules (registration, login, initial admin seed)."""

import logging
from datetime import datetime, timezone
from uuid import uuid4

from app.core.config import Settings
from app.core.exceptions import ConflictException, UnauthorizedException
from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.user_repository import UserRepository
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    UserInDB,
    UserResponse,
    UserRole,
    UserStatus,
)

logger = logging.getLogger(__name__)


def to_user_response(user: UserInDB) -> UserResponse:
    """Convert an internal UserInDB record into a safe public UserResponse."""
    return UserResponse(**user.model_dump(exclude={"password_hash"}))


class AuthService:
    """Handles user registration, login, and initial admin seeding."""

    def __init__(self, user_repo: UserRepository, app_settings: Settings) -> None:
        self._user_repo = user_repo
        self._settings = app_settings

    def register_user(self, payload: RegisterRequest) -> UserResponse:
        """Register a new DONOR or NGO user with an Argon2-hashed password."""
        normalized_email = payload.email.strip().lower()
        existing = self._user_repo.get_by_email(normalized_email)
        if existing is not None:
            raise ConflictException(
                message="An account with this email already exists.",
                errors=[{"field": "email", "message": "Email is already registered."}],
            )

        role = UserRole(payload.role.value)
        is_ngo = role == UserRole.NGO

        new_user = UserInDB(
            id=f"usr-{uuid4().hex[:12]}",
            name=payload.name,
            email=normalized_email,
            phone=payload.phone,
            role=role,
            organization_name=payload.organization_name,
            organization_address=payload.organization_address,
            registration_number=payload.registration_number,
            address=payload.address,
            latitude=payload.latitude,
            longitude=payload.longitude,
            # NGOs start unverified until an ADMIN verifies them (Frontend Contract).
            verified=not is_ngo,
            status=UserStatus.PENDING_VERIFICATION if is_ngo else UserStatus.ACTIVE,
            created_at=datetime.now(timezone.utc),
            password_hash=hash_password(payload.password),
        )

        saved = self._user_repo.create(new_user)
        return to_user_response(saved)

    def login_user(self, payload: LoginRequest) -> LoginResponse:
        """Authenticate a user by email/password and issue a JWT access token."""
        normalized_email = payload.email.strip().lower()
        user = self._user_repo.get_by_email(normalized_email)

        if user is None or not verify_password(payload.password, user.password_hash):
            raise UnauthorizedException("Invalid email or password.")

        token = create_access_token(
            user_id=user.id,
            role=user.role.value,
            secret_key=self._settings.jwt_secret_key,
            algorithm=self._settings.jwt_algorithm,
            expires_minutes=self._settings.jwt_access_token_expire_minutes,
        )

        return LoginResponse(
            access_token=token,
            token_type="bearer",
            user=to_user_response(user),
        )

    def seed_initial_admin(self) -> UserResponse | None:
        """Create the first ADMIN account from environment variables if configured.

        Safe to call multiple times: does nothing if the email already exists.
        Never hardcodes credentials or logs the admin password.
        """
        admin_email = self._settings.admin_email.strip().lower()
        admin_password = self._settings.admin_password
        admin_name = self._settings.admin_name.strip() or "FoodLoop Admin"

        if not admin_email or not admin_password:
            logger.warning(
                "ADMIN_EMAIL or ADMIN_PASSWORD not set in environment; skipping initial admin seed."
            )
            return None

        existing = self._user_repo.get_by_email(admin_email)
        if existing is not None:
            return to_user_response(existing)

        admin_user = UserInDB(
            id=f"usr-admin-{uuid4().hex[:8]}",
            name=admin_name,
            email=admin_email,
            phone="0000000000",
            role=UserRole.ADMIN,
            organization_name="FoodLoop Operations",
            organization_address=None,
            registration_number=None,
            address="FoodLoop Headquarters",
            latitude=None,
            longitude=None,
            verified=True,
            status=UserStatus.ACTIVE,
            created_at=datetime.now(timezone.utc),
            password_hash=hash_password(admin_password),
        )

        saved = self._user_repo.create(admin_user)
        logger.info("Initial ADMIN account seeded for %s.", saved.email)
        return to_user_response(saved)
