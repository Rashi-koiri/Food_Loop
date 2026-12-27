from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models import NGOProfile, User
from app.schemas import LoginRequest, RegisterRequest, TokenResponse, UserOut

router = APIRouter(prefix="/auth", tags=["Authentication"])


def serialize_user(user: User) -> UserOut:
    ngo = user.ngo_profile
    is_verified = ngo.verification_status == "verified" if ngo else True
    account_status = (
        "pending_verification"
        if ngo and ngo.verification_status == "pending"
        else ("active" if user.is_active else "inactive")
    )
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        phone=user.phone,
        role=user.role,
        organizationName=ngo.org_name if ngo else None,
        address=ngo.address if ngo else None,
        city=ngo.city if ngo else None,
        verified=is_verified,
        status=account_status,
        joinedAt=user.created_at.strftime("%Y-%m-%d") if user.created_at else "",
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    display_name = (payload.name or payload.fullName or "").strip()
    if len(display_name) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Name is required and must be at least 2 characters.",
        )

    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    if payload.role == "ngo" and (not payload.organizationName or not payload.address):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="NGO registration requires organizationName and address.",
        )

    user = User(
        name=display_name,
        email=normalized_email,
        password_hash=hash_password(payload.password),
        phone=payload.phone.strip() if payload.phone else None,
        role=payload.role,
    )
    db.add(user)
    db.flush()

    if payload.role == "ngo":
        ngo_profile = NGOProfile(
            user_id=user.id,
            org_name=payload.organizationName.strip(),
            registration_number=payload.registrationNumber.strip() if payload.registrationNumber else None,
            address=payload.address.strip(),
            city=payload.city.strip() if payload.city else None,
        )
        db.add(ngo_profile)

    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is inactive.",
        )

    token = create_access_token(user.id, user.role)
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)
