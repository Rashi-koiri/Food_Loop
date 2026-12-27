"""FastAPI dependencies for repositories, services, auth, and role checks."""

from collections.abc import Callable
from threading import RLock

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_access_token
from app.repositories.donation_repository import DonationRepository, InMemoryDonationRepository
from app.repositories.match_repository import InMemoryMatchRepository, MatchRepository
from app.repositories.notification_repository import (
    InMemoryNotificationRepository,
    NotificationRepository,
)
from app.repositories.request_repository import InMemoryRequestRepository, RequestRepository
from app.repositories.tracking_repository import InMemoryTrackingRepository, TrackingRepository
from app.repositories.user_repository import InMemoryUserRepository, UserRepository
from app.schemas.auth import UserResponse, UserRole
from app.services.admin_service import AdminService
from app.services.auth_service import AuthService, to_user_response
from app.services.donation_service import DonationService
from app.services.matching_service import MatchingService
from app.services.notification_service import NotificationService
from app.services.prediction_service import PlaceholderPredictionService, PredictionService
from app.services.request_service import RequestService
from app.services.tracking_service import TrackingService
from app.services.user_service import UserService

# Single in-memory repositories shared across requests until MySQL replaces them.
_user_repository = InMemoryUserRepository()
_donation_repository = InMemoryDonationRepository()
_request_repository = InMemoryRequestRepository()
_match_repository = InMemoryMatchRepository()
_tracking_repository = InMemoryTrackingRepository()
_notification_repository = InMemoryNotificationRepository()
_match_accept_lock = RLock()

# Enables the "Authorize" button in Swagger UI (/docs) using Bearer tokens.
bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repository() -> UserRepository:
    """Provide the active UserRepository implementation."""
    return _user_repository


def get_donation_repository() -> DonationRepository:
    """Provide the active DonationRepository implementation."""
    return _donation_repository


def get_request_repository() -> RequestRepository:
    """Provide the active RequestRepository implementation."""
    return _request_repository


def get_match_repository() -> MatchRepository:
    """Provide the active MatchRepository implementation."""
    return _match_repository


def get_tracking_repository() -> TrackingRepository:
    """Provide the active TrackingRepository implementation."""
    return _tracking_repository


def get_notification_repository() -> NotificationRepository:
    """Provide the active NotificationRepository implementation."""
    return _notification_repository


def get_notification_service(
    notification_repo: NotificationRepository = Depends(get_notification_repository),
    donation_repo: DonationRepository = Depends(get_donation_repository),
    match_repo: MatchRepository = Depends(get_match_repository),
) -> NotificationService:
    """Provide a NotificationService wired to repositories for alerts and DEADLINE_NEAR."""
    return NotificationService(
        notification_repo=notification_repo,
        donation_repo=donation_repo,
        match_repo=match_repo,
    )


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


def get_tracking_service(
    tracking_repo: TrackingRepository = Depends(get_tracking_repository),
    match_repo: MatchRepository = Depends(get_match_repository),
    donation_repo: DonationRepository = Depends(get_donation_repository),
    request_repo: RequestRepository = Depends(get_request_repository),
    notification_service: NotificationService = Depends(get_notification_service),
) -> TrackingService:
    """Provide a TrackingService wired to repositories, notifications, and the shared lock."""
    return TrackingService(
        tracking_repo=tracking_repo,
        match_repo=match_repo,
        donation_repo=donation_repo,
        request_repo=request_repo,
        lock=_match_accept_lock,
        notification_service=notification_service,
    )


def get_donation_service(
    donation_repo: DonationRepository = Depends(get_donation_repository),
    user_repo: UserRepository = Depends(get_user_repository),
    tracking_service: TrackingService = Depends(get_tracking_service),
    notification_service: NotificationService = Depends(get_notification_service),
) -> DonationService:
    """Provide a DonationService wired to repositories, tracking sync, and notifications."""
    return DonationService(
        donation_repo=donation_repo,
        user_repo=user_repo,
        tracking_service=tracking_service,
        notification_service=notification_service,
    )


def get_request_service(
    request_repo: RequestRepository = Depends(get_request_repository),
    app_settings: Settings = Depends(get_settings),
    match_repo: MatchRepository = Depends(get_match_repository),
    donation_repo: DonationRepository = Depends(get_donation_repository),
    notification_service: NotificationService = Depends(get_notification_service),
) -> RequestService:
    """Provide a RequestService wired to repositories, settings, and notifications."""
    return RequestService(
        request_repo=request_repo,
        app_settings=app_settings,
        match_repo=match_repo,
        donation_repo=donation_repo,
        notification_service=notification_service,
    )


def get_prediction_service() -> PredictionService:
    """Provide the ML prediction interface (currently placeholder returning 501)."""
    return PlaceholderPredictionService()


def get_matching_service(
    match_repo: MatchRepository = Depends(get_match_repository),
    donation_repo: DonationRepository = Depends(get_donation_repository),
    request_repo: RequestRepository = Depends(get_request_repository),
    prediction_service: PredictionService = Depends(get_prediction_service),
    app_settings: Settings = Depends(get_settings),
    tracking_service: TrackingService = Depends(get_tracking_service),
    notification_service: NotificationService = Depends(get_notification_service),
) -> MatchingService:
    """Provide a MatchingService wired to repositories, PredictionService, tracking, and alerts."""
    return MatchingService(
        match_repo=match_repo,
        donation_repo=donation_repo,
        request_repo=request_repo,
        prediction_service=prediction_service,
        app_settings=app_settings,
        accept_lock=_match_accept_lock,
        tracking_service=tracking_service,
        notification_service=notification_service,
    )


def get_admin_service(
    user_repo: UserRepository = Depends(get_user_repository),
    donation_repo: DonationRepository = Depends(get_donation_repository),
    request_repo: RequestRepository = Depends(get_request_repository),
    match_repo: MatchRepository = Depends(get_match_repository),
    notification_repo: NotificationRepository = Depends(get_notification_repository),
) -> AdminService:
    """Provide an AdminService wired to all repositories for real platform counts."""
    return AdminService(
        user_repo=user_repo,
        donation_repo=donation_repo,
        request_repo=request_repo,
        match_repo=match_repo,
        notification_repo=notification_repo,
    )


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
