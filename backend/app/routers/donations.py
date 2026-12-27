from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_role
from app.database import get_db
from app.models import Claim, Donation, User
from app.services.ml_service import predict_urgency_scores
from app.schemas import (
    ClaimCreate,
    ClaimOut,
    DonationCreate,
    DonationOut,
    StatusUpdateRequest,
)

router = APIRouter(prefix="/donations", tags=["Donations"])


def serialize_claim(claim: Claim) -> ClaimOut:
    ngo_name = (
        claim.ngo.ngo_profile.org_name
        if claim.ngo and claim.ngo.ngo_profile
        else (claim.ngo.name if claim.ngo else None)
    )
    return ClaimOut(
        id=claim.id,
        donation_id=claim.donation_id,
        ngo_id=claim.ngo_id,
        ngo_name=ngo_name,
        status=claim.status,
        notes=claim.notes,
        claimed_at=claim.claimed_at,
        pickup_scheduled_at=claim.pickup_scheduled_at,
        in_transit_at=claim.in_transit_at,
        completed_at=claim.completed_at,
    )


def serialize_donation(donation: Donation) -> DonationOut:
    now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
    expiry_naive = (
        donation.expiry_time.replace(tzinfo=None)
        if donation.expiry_time.tzinfo is not None
        else donation.expiry_time
    )
    hours_left = max(0.1, (expiry_naive - now_naive).total_seconds() / 3600.0)
    urgency_info = predict_urgency_scores(
        food_category=donation.food_category,
        quantity=float(donation.quantity),
        hours_until_expiry=hours_left,
        distance_km=5.0,
        pickup_hour=expiry_naive.hour,
    )

    return DonationOut(
        id=donation.id,
        donor_id=donation.donor_id,
        donor_name=donation.donor.name if donation.donor else None,
        title=donation.title,
        description=donation.description,
        food_category=donation.food_category,
        quantity=float(donation.quantity),
        unit=donation.unit,
        pickup_address=donation.pickup_address,
        lat=float(donation.lat),
        lng=float(donation.lng),
        expiry_time=donation.expiry_time,
        image_url=donation.image_url,
        status=donation.status,
        created_at=donation.created_at,
        claim=serialize_claim(donation.claim) if donation.claim else None,
        urgency_level=urgency_info["urgency_level"],
        urgency_probabilities=urgency_info["probabilities"],
    )


@router.get("", response_model=List[DonationOut])
def list_donations(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    food_category: Optional[str] = Query(default=None),
    donor_id: Optional[int] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Donation)
    if status_filter:
        query = query.filter(Donation.status == status_filter)
    if food_category:
        query = query.filter(Donation.food_category == food_category)
    if donor_id:
        query = query.filter(Donation.donor_id == donor_id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Donation.title.ilike(term),
                Donation.description.ilike(term),
                Donation.pickup_address.ilike(term),
            )
        )

    donations = query.order_by(Donation.created_at.desc()).all()
    return [serialize_donation(d) for d in donations]


@router.get("/{donation_id}", response_model=DonationOut)
def get_donation(donation_id: int, db: Session = Depends(get_db)):
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation not found.")
    return serialize_donation(donation)


@router.post("", response_model=DonationOut, status_code=status.HTTP_201_CREATED)
def create_donation(
    payload: DonationCreate,
    current_user: User = Depends(require_role("donor", "admin")),
    db: Session = Depends(get_db),
):
    donation = Donation(
        donor_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        food_category=payload.food_category,
        quantity=payload.quantity,
        unit=payload.unit,
        pickup_address=payload.pickup_address.strip(),
        lat=payload.lat,
        lng=payload.lng,
        expiry_time=payload.expiry_time,
        image_url=payload.image_url,
        status="available",
    )
    db.add(donation)
    db.commit()
    db.refresh(donation)
    return serialize_donation(donation)


@router.post("/{donation_id}/claim", response_model=DonationOut)
def claim_donation(
    donation_id: int,
    payload: Optional[ClaimCreate] = None,
    current_user: User = Depends(require_role("ngo", "admin")),
    db: Session = Depends(get_db),
):
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation not found.")

    if donation.status != "available" or donation.claim is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This donation is no longer available to claim.",
        )

    claim = Claim(
        donation_id=donation.id,
        ngo_id=current_user.id,
        status="claimed",
        notes=payload.notes.strip() if payload and payload.notes else None,
    )
    donation.status = "claimed"
    db.add(claim)
    db.commit()
    db.refresh(donation)
    return serialize_donation(donation)


@router.patch("/{donation_id}/status", response_model=DonationOut)
def update_donation_status(
    donation_id: int,
    payload: StatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation not found.")

    claim = donation.claim
    if current_user.role != "admin":
        is_donor = current_user.id == donation.donor_id
        is_claiming_ngo = claim is not None and current_user.id == claim.ngo_id
        if not (is_donor or is_claiming_ngo):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this donation's status.",
            )

    now = datetime.now(timezone.utc).replace(tzinfo=None)

    if claim:
        claim.status = payload.status
        if payload.notes is not None:
            claim.notes = payload.notes.strip()
        if payload.status == "pickup_scheduled" and not claim.pickup_scheduled_at:
            claim.pickup_scheduled_at = now
        elif payload.status == "in_transit" and not claim.in_transit_at:
            claim.in_transit_at = now
        elif payload.status == "completed" and not claim.completed_at:
            claim.completed_at = now

    if payload.status == "pickup_scheduled":
        donation.status = "claimed"
    elif payload.status == "in_transit":
        donation.status = "in_transit"
    elif payload.status == "completed":
        donation.status = "completed"
    elif payload.status == "cancelled":
        donation.status = "cancelled"

    db.commit()
    db.refresh(donation)
    return serialize_donation(donation)
