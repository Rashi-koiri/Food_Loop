"""Tracking routes: view history and update delivery status by match_id."""

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.core.dependencies import get_current_user, get_tracking_service
from app.core.responses import success_response
from app.schemas.auth import UserResponse
from app.schemas.tracking import TrackingUpdateRequest
from app.services.tracking_service import TrackingService

router = APIRouter(prefix="/api/tracking", tags=["Tracking"])


@router.get("/{match_id}", summary="Get current tracking status and full history for a match")
def get_tracking(
    match_id: str,
    current_user: UserResponse = Depends(get_current_user),
    tracking_service: TrackingService = Depends(get_tracking_service),
) -> JSONResponse:
    """Return delivery status, donation status, allowed next steps, and history."""
    tracking = tracking_service.get_tracking(match_id, current_user)
    return success_response(
        status_code=200,
        message="Tracking details retrieved successfully",
        data=tracking,
    )


@router.post("/{match_id}", summary="Advance tracking status for an accepted match")
def update_tracking_status(
    match_id: str,
    payload: TrackingUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    tracking_service: TrackingService = Depends(get_tracking_service),
) -> JSONResponse:
    """Update status using the single transitions table and role permission rules."""
    tracking = tracking_service.update_status(match_id, current_user, payload)
    return success_response(
        status_code=200,
        message="Tracking status updated successfully",
        data=tracking,
    )
