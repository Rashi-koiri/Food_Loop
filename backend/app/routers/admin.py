"""Admin-only routes: dashboard counts, users list, NGO verify/reject, donations, matches."""

from typing import Optional

from fastapi import APIRouter, Body, Depends, Query
from fastapi.responses import JSONResponse

from app.core.dependencies import get_admin_service, require_role
from app.core.responses import success_response
from app.schemas.admin import VerifyAction, VerifyUserRequest
from app.schemas.auth import UserRole
from app.services.admin_service import AdminService

# Router-level guard enforces ADMIN only (401 unauthenticated, 403 for DONOR/NGO).
router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
    dependencies=[Depends(require_role(UserRole.ADMIN))],
)


@router.get("/dashboard", summary="Get real platform totals and counts by status")
def get_admin_dashboard(
    admin_service: AdminService = Depends(get_admin_service),
) -> JSONResponse:
    """Return live repository counts only (no sample/demo series)."""
    dashboard = admin_service.get_dashboard()
    return success_response(
        status_code=200,
        message="Admin dashboard retrieved successfully",
        data=dashboard,
    )


@router.get("/users", summary="List platform users with optional filters")
def list_admin_users(
    role: Optional[str] = Query(default=None, description="DONOR, NGO, or ADMIN"),
    verified: Optional[bool] = Query(default=None, description="true or false"),
    status: Optional[str] = Query(
        default=None, description="ACTIVE, PENDING_VERIFICATION, or REJECTED"
    ),
    search: Optional[str] = Query(
        default=None, description="Case-insensitive search on name, email, organization_name"
    ),
    admin_service: AdminService = Depends(get_admin_service),
) -> JSONResponse:
    """Return filtered list of users without password hashes."""
    users = admin_service.list_users(
        role=role,
        verified=verified,
        status=status,
        search=search,
    )
    return success_response(
        status_code=200,
        message="Users retrieved successfully",
        data=users,
    )


@router.patch("/users/{user_id}/verify", summary="Verify or reject an NGO account")
def verify_or_reject_ngo(
    user_id: str,
    payload: Optional[VerifyUserRequest] = Body(default=None),
    admin_service: AdminService = Depends(get_admin_service),
) -> JSONResponse:
    """Accept optional {'action': 'verify' | 'reject'} (defaults to 'verify')."""
    action = payload.action if payload is not None else VerifyAction.VERIFY
    updated_user = admin_service.verify_user(user_id=user_id, action=action)
    message = "NGO verified successfully" if action == VerifyAction.VERIFY else "NGO rejected"
    return success_response(
        status_code=200,
        message=message,
        data=updated_user,
    )


@router.get("/donations", summary="List all platform donations with optional filters")
def list_admin_donations(
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    food_type: Optional[str] = Query(default=None),
    donor_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(
        default=None, description="Search food_name, donor_name, area, pickup_address"
    ),
    admin_service: AdminService = Depends(get_admin_service),
) -> JSONResponse:
    """Return all donations across the platform using effective status."""
    donations = admin_service.list_donations(
        status=status,
        category=category,
        food_type=food_type,
        donor_id=donor_id,
        search=search,
    )
    return success_response(
        status_code=200,
        message="Admin donations retrieved successfully",
        data=donations,
    )


@router.get("/matches", summary="List all platform matches with optional filters")
def list_admin_matches(
    status: Optional[str] = Query(default=None),
    donation_id: Optional[str] = Query(default=None),
    ngo_id: Optional[str] = Query(default=None),
    donor_id: Optional[str] = Query(default=None),
    admin_service: AdminService = Depends(get_admin_service),
) -> JSONResponse:
    """Return all matches across the platform."""
    matches = admin_service.list_matches(
        status=status,
        donation_id=donation_id,
        ngo_id=ngo_id,
        donor_id=donor_id,
    )
    return success_response(
        status_code=200,
        message="Admin matches retrieved successfully",
        data=matches,
    )
