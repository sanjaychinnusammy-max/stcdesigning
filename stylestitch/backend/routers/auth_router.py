"""Authentication and profile endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import create_access_token, get_current_user, hash_password, verify_password
from ..database import get_db
from ..models import TailorShop, User
from ..schemas import LoginRequest, ProfileUpdateRequest, RegisterRequest
from ..serializers import serialize_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> dict:
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        phone=payload.phone.strip(),
    )
    db.add(user)
    db.flush()

    if payload.role == "tailor":
        shop = TailorShop(
            owner_id=user.id,
            name=(payload.shop_name or f"{user.name}'s Atelier").strip(),
            city=(payload.shop_city or "Bengaluru").strip(),
            specialty=(payload.shop_specialty or "Custom Tailoring & Embroidery").strip(),
            bio="Independent partner tailoring shop registered on StyleStitch.",
            verified=True,
            is_sample=False,
        )
        db.add(shop)

    db.commit()
    db.refresh(user)
    return {
        "access_token": create_access_token(user),
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> dict:
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return {
        "access_token": create_access_token(user),
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.get("/me")
def get_me(user: User = Depends(get_current_user)) -> dict:
    return {"user": serialize_user(user)}


@router.put("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    user.name = payload.name.strip()
    user.phone = payload.phone.strip()
    db.commit()
    db.refresh(user)
    return {"user": serialize_user(user)}
