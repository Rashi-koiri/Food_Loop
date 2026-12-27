"""Authentication routes: register, login, and protected current-user check."""

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.core.dependencies import get_auth_service, get_current_user
from app.core.responses import success_response
from app.schemas.auth import LoginRequest, RegisterRequest, UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", status_code=201, summary="Register a new DONOR or NGO account")
def register(
    payload: RegisterRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> JSONResponse:
    """Create a new DONOR or NGO user account (ADMIN self-registration is blocked)."""
    user = auth_service.register_user(payload)
    return success_response(
        status_code=201,
        message="Account created successfully",
        data=user,
    )


@router.post("/login", summary="Log in and receive a JWT access token")
def login(
    payload: LoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> JSONResponse:
    """Authenticate with email and password and return an access token plus user profile."""
    login_data = auth_service.login_user(payload)
    return success_response(
        status_code=200,
        message="Login successful",
        data=login_data,
    )


@router.get("/me", summary="Get the currently authenticated user (example protected route)")
def get_me(current_user: UserResponse = Depends(get_current_user)) -> JSONResponse:
    """Verify the Bearer JWT token and return the logged-in user's profile."""
    return success_response(
        status_code=200,
        message="Authenticated user retrieved successfully",
        data=current_user,
    )
