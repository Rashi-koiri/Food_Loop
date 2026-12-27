from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.database import get_db
from app.models import NGOProfile, User
from app.routers.auth import serialize_user
from app.schemas import NGOVerifyRequest, UserOut

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/users", response_model=List[UserOut])
def list_all_users(
    _: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [serialize_user(u) for u in users]


@router.patch("/ngos/{user_id}/verify", response_model=UserOut)
def verify_ngo(
    user_id: int,
    payload: NGOVerifyRequest,
    admin_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id, User.role == "ngo").first()
    if not user or not user.ngo_profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="NGO user not found.")

    profile: NGOProfile = user.ngo_profile
    profile.verification_status = payload.verification_status
    profile.verified_by = admin_user.id
    profile.verified_at = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.patch("/users/{user_id}/toggle-active", response_model=UserOut)
def toggle_user_active(
    user_id: int,
    admin_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own admin account.",
        )

    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return serialize_user(user)
