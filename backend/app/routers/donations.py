"""Donation routes: create, list/filter, detail, update, and cancel."""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse

from app.core.dependencies import get_donation_service, require_role
from app.core.responses import success_response
from app.schemas.auth import UserResponse, UserRole
from app.schemas.donation import DonationCreateRequest, DonationUpdateRequest
from app.services.donation_service import DonationService

router = APIRouter(prefix="/api/donations", tags=["Donations"])


@router.post("", status_code=201, summary="Create a new food donation (DONOR only)")
def create_donation(
    payload: DonationCreateRequest,
    current_user: UserResponse = Depends(require_role(UserRole.DONOR)),
    donation_service: DonationService = Depends(get_donation_service),
) -> JSONResponse:
    """Create a surplus food listing owned by the authenticated DONOR."""
    donation = donation_service.create_donation(current_user, payload)
    return success_response(
        status_code=201,
        message="Donation created successfully",
        data=donation,
    )


@router.get("", summary="List and filter donations")
def list_donations(
    category: Optional[str] = Query(default=None, description="Filter by food_category"),
    status: Optional[str] = Query(default=None, description="Filter by donation status"),
    food_type: Optional[str] = Query(default=None, description="Filter by VEG or NON_VEG"),
    min_quantity: Optional[float] = Query(default=None, ge=0, description="Minimum quantity"),
    latitude: Optional[float] = Query(default=None, ge=-90.0, le=90.0, description="Reference latitude"),
    longitude: Optional[float] = Query(default=None, ge=-180.0, le=180.0, description="Reference longitude"),
    radius_km: Optional[float] = Query(default=None, gt=0, description="Max Haversine radius in km"),
    search: Optional[str] = Query(default=None, description="Keyword search"),
    deadline_hours: Optional[float] = Query(
        default=None,
        gt=0,
        description="Only LISTED donations expiring within this many hours",
    ),
    donation_service: DonationService = Depends(get_donation_service),
) -> JSONResponse:
    """Return donations matching optional filters (sorted by distance when lat/lng provided)."""
    donations = donation_service.list_donations(
        category=category,
        status=status,
        food_type=food_type,
        min_quantity=min_quantity,
        latitude=latitude,
        longitude=longitude,
        radius_km=radius_km,
        search=search,
        deadline_hours=deadline_hours,
    )
    return success_response(
        status_code=200,
        message="Donations retrieved successfully",
        data=donations,
    )


@router.get("/{donation_id}", summary="Get a single donation by ID")
def get_donation(
    donation_id: str,
    donation_service: DonationService = Depends(get_donation_service),
) -> JSONResponse:
    """Return details for a single donation (or 404 if missing)."""
    donation = donation_service.get_donation(donation_id)
    return success_response(
        status_code=200,
        message="Donation retrieved successfully",
        data=donation,
    )


@router.put("/{donation_id}", summary="Edit a LISTED donation (owner DONOR only)")
def update_donation(
    donation_id: str,
    payload: DonationUpdateRequest,
    current_user: UserResponse = Depends(require_role(UserRole.DONOR)),
    donation_service: DonationService = Depends(get_donation_service),
) -> JSONResponse:
    """Update fields on a LISTED donation owned by the authenticated DONOR."""
    updated = donation_service.update_donation(donation_id, current_user, payload)
    return success_response(
        status_code=200,
        message="Donation updated successfully",
        data=updated,
    )


@router.patch("/{donation_id}/cancel", summary="Cancel a donation (owner DONOR only)")
def cancel_donation(
    donation_id: str,
    current_user: UserResponse = Depends(require_role(UserRole.DONOR)),
    donation_service: DonationService = Depends(get_donation_service),
) -> JSONResponse:
    """Cancel a donation owned by the authenticated DONOR (blocked after pickup)."""
    cancelled = donation_service.cancel_donation(donation_id, current_user)
    return success_response(
        status_code=200,
        message="Donation cancelled successfully",
        data=cancelled,
    )
