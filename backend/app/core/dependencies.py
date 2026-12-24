"""FastAPI dependencies for repositories, services, auth, and role checks."""

from collections.abc import Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_access_token
from app.repositories.user_repository import InMemoryUserRepository, UserRepository
from app.schemas.auth import UserResponse, UserRole
from app.services.auth_service import AuthService, to_user_response
from app.services.user_service import UserService

# Single in-memory user repository shared across requests until MySQL replaces it.
_user_repository = InMemoryUserRepository()

# Enables the "Authorize" button in Swagger UI (/docs) using Bearer tokens.
bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repository() -> UserRepository:
    """Provide the active UserRepository implementation."""
    return _user_repository


def get_auth_service(
    user_repo: UserRepository = Depends(get_user_repository),
    app_settings: Settings = Depends(get_settings),
) -> AuthService:
    """Provide an AuthService wired to the current repository and settings."""
    return AuthService(user_repo=user_repo, app_settings=app_settings)


def get_user_service(
    user_repo: UserRepository = Depends(get_user_repository),
) -> UserService:
    """Provide a UserService wired to the current repository."""
    return UserService(user_repo=user_repo)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    user_repo: UserRepository = Depends(get_user_repository),
    app_settings: Settings = Depends(get_settings),
) -> UserResponse:
    """Extract, verify, and load the currently authenticated user from a Bearer JWT."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise UnauthorizedException("Authentication token is missing.")

    payload = decode_access_token(
        token=credentials.credentials,
        secret_key=app_settings.jwt_secret_key,
        algorithm=app_settings.jwt_algorithm,
    )

    user_id = str(payload["sub"])
    user = user_repo.get_by_id(user_id)
    if user is None:
        raise UnauthorizedException("User account for this token was not found.")

    return to_user_response(user)


def require_role(*allowed_roles: UserRole | str) -> Callable[..., UserResponse]:
    """Return a dependency that allows only users with one of the given roles."""
    normalized_roles = {
        role.value.upper() if isinstance(role, UserRole) else str(role).strip().upper()
        for role in allowed_roles
    }

    def role_checker(current_user: UserResponse = Depends(get_current_user)) -> UserResponse:
        if current_user.role.value.upper() not in normalized_roles:
            raise ForbiddenException("You do not have permission to perform this action.")
        return current_user

    return role_checker
