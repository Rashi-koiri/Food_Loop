"""User profile routes (view and update own profile)."""

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.core.dependencies import get_current_user, get_user_service
from app.core.responses import success_response
from app.schemas.auth import UserResponse
from app.schemas.user import UpdateProfileRequest
from app.services.user_service import UserService

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/me", summary="Get the current user's profile")
def get_my_profile(
    current_user: UserResponse = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
) -> JSONResponse:
    """Return the authenticated user's profile."""
    profile = user_service.get_profile(current_user.id)
    return success_response(
        status_code=200,
        message="Profile retrieved successfully",
        data=profile,
    )


@router.put("/me", summary="Update the current user's profile")
def update_my_profile(
    payload: UpdateProfileRequest,
    current_user: UserResponse = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
) -> JSONResponse:
    """Update editable fields on the authenticated user's profile."""
    updated = user_service.update_profile(current_user.id, payload)
    return success_response(
        status_code=200,
        message="Profile updated successfully",
        data=updated,
    )
