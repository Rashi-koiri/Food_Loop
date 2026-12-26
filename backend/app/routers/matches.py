"""Matching routes: recommendations, direct claim, accept, and reject."""

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.core.dependencies import get_matching_service, require_role
from app.core.responses import success_response
from app.schemas.auth import UserResponse, UserRole
from app.services.matching_service import MatchingService

router = APIRouter(prefix="/api/matches", tags=["Matching"])


@router.get("/recommended", summary="Get ranked match recommendations (NGO or DONOR)")
def get_recommended_matches(
    current_user: UserResponse = Depends(require_role(UserRole.NGO, UserRole.DONOR)),
    matching_service: MatchingService = Depends(get_matching_service),
) -> JSONResponse:
    """Return ranked PENDING matches (creates or updates stored pairs without duplicates)."""
    matches = matching_service.get_recommended(current_user)
    return success_response(
        status_code=200,
        message="Recommended matches retrieved successfully",
        data=matches,
    )


@router.post("/claim/{donation_id}", status_code=201, summary="Directly claim a donation (NGO only)")
def claim_donation(
    donation_id: str,
    current_user: UserResponse = Depends(require_role(UserRole.NGO)),
    matching_service: MatchingService = Depends(get_matching_service),
) -> JSONResponse:
    """Claim an available LISTED donation directly without creating a Phase 4 request."""
    match = matching_service.claim_donation(donation_id, current_user)
    return success_response(
        status_code=201,
        message="Donation claimed successfully",
        data=match,
    )


@router.patch("/{match_id}/accept", summary="Accept a PENDING match (owner NGO only)")
def accept_match(
    match_id: str,
    current_user: UserResponse = Depends(require_role(UserRole.NGO)),
    matching_service: MatchingService = Depends(get_matching_service),
) -> JSONResponse:
    """Accept a PENDING match atomically, blocking duplicate or concurrent acceptance."""
    accepted = matching_service.accept_match(match_id, current_user)
    return success_response(
        status_code=200,
        message="Match accepted successfully",
        data=accepted,
    )


@router.patch("/{match_id}/reject", summary="Reject a PENDING match (owner NGO only)")
def reject_match(
    match_id: str,
    current_user: UserResponse = Depends(require_role(UserRole.NGO)),
    matching_service: MatchingService = Depends(get_matching_service),
) -> JSONResponse:
    """Reject a PENDING match (donation remains LISTED)."""
    rejected = matching_service.reject_match(match_id, current_user)
    return success_response(
        status_code=200,
        message="Match rejected successfully",
        data=rejected,
    )
