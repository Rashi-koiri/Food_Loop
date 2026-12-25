"""NGO food-need request routes: create, list/filter, edit, and cancel."""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse

from app.core.dependencies import get_request_service, require_role
from app.core.responses import success_response
from app.schemas.auth import UserResponse, UserRole
from app.schemas.request import NgoRequestCreate, NgoRequestUpdate
from app.services.request_service import RequestService

router = APIRouter(prefix="/api/requests", tags=["NGO Requests"])


@router.post("", status_code=201, summary="Create a new food-need request (NGO only)")
def create_request(
    payload: NgoRequestCreate,
    current_user: UserResponse = Depends(require_role(UserRole.NGO)),
    request_service: RequestService = Depends(get_request_service),
) -> JSONResponse:
    """Create an OPEN food-need request owned by the authenticated NGO."""
    created = request_service.create_request(current_user, payload)
    return success_response(
        status_code=201,
        message="Request created successfully",
        data=created,
    )


@router.get("", summary="List NGO food-need requests (NGO sees own, ADMIN sees all)")
def list_requests(
    status: Optional[str] = Query(default=None, description="Filter by request status"),
    category: Optional[str] = Query(default=None, description="Filter by food_category"),
    food_type: Optional[str] = Query(default=None, description="Filter by VEG or NON_VEG"),
    min_quantity: Optional[float] = Query(default=None, ge=0, description="Minimum quantity_needed"),
    needed_within_hours: Optional[float] = Query(
        default=None,
        gt=0,
        description="Only OPEN requests needed within this many hours",
    ),
    search: Optional[str] = Query(default=None, description="Search notes or ngo_name"),
    current_user: UserResponse = Depends(require_role(UserRole.NGO, UserRole.ADMIN)),
    request_service: RequestService = Depends(get_request_service),
) -> JSONResponse:
    """Return own requests for NGOs or all requests for ADMINs."""
    items = request_service.list_requests(
        current_user=current_user,
        status=status,
        category=category,
        food_type=food_type,
        min_quantity=min_quantity,
        needed_within_hours=needed_within_hours,
        search=search,
    )
    return success_response(
        status_code=200,
        message="Requests retrieved successfully",
        data=items,
    )


@router.put("/{request_id}", summary="Edit an OPEN food-need request (owner NGO only)")
def update_request(
    request_id: str,
    payload: NgoRequestUpdate,
    current_user: UserResponse = Depends(require_role(UserRole.NGO)),
    request_service: RequestService = Depends(get_request_service),
) -> JSONResponse:
    """Update fields on an OPEN request owned by the authenticated NGO."""
    updated = request_service.update_request(request_id, current_user, payload)
    return success_response(
        status_code=200,
        message="Request updated successfully",
        data=updated,
    )


@router.patch("/{request_id}/cancel", summary="Cancel a food-need request (owner NGO only)")
def cancel_request(
    request_id: str,
    current_user: UserResponse = Depends(require_role(UserRole.NGO)),
    request_service: RequestService = Depends(get_request_service),
) -> JSONResponse:
    """Cancel a request owned by the authenticated NGO (allowed when OPEN or MATCHED)."""
    cancelled = request_service.cancel_request(request_id, current_user)
    return success_response(
        status_code=200,
        message="Request cancelled successfully",
        data=cancelled,
    )
