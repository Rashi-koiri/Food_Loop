from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.database import get_db
from app.models import Claim, NGOProfile, User
from app.routers.donations import serialize_claim
from app.schemas import ClaimOut, NGOProfileOut

router = APIRouter(prefix="/ngos", tags=["NGOs"])


@router.get("/nearby", response_model=List[NGOProfileOut])
def list_nearby_ngos(db: Session = Depends(get_db)):
    profiles = (
        db.query(NGOProfile)
        .filter(NGOProfile.verification_status == "verified")
        .order_by(NGOProfile.created_at.desc())
        .all()
    )
    return [
        NGOProfileOut(
            id=p.id,
            user_id=p.user_id,
            org_name=p.org_name,
            registration_number=p.registration_number,
            address=p.address,
            city=p.city,
            lat=float(p.lat) if p.lat is not None else None,
            lng=float(p.lng) if p.lng is not None else None,
            verification_status=p.verification_status,
        )
        for p in profiles
    ]


@router.get("/my-claims", response_model=List[ClaimOut])
def list_my_claims(
    current_user: User = Depends(require_role("ngo", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Claim)
    if current_user.role == "ngo":
        query = query.filter(Claim.ngo_id == current_user.id)
    claims = query.order_by(Claim.claimed_at.desc()).all()
    return [serialize_claim(c) for c in claims]
