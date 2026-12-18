"""Customer dashboard endpoints: measurements, addresses, wishlist, saved designs, orders."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import (
    DeliveryAddress,
    Fabric,
    MeasurementProfile,
    Order,
    SavedDesign,
    User,
    WishlistItem,
)
from ..schemas import AddressPayload, MeasurementPayload, SavedDesignPayload
from ..serializers import (
    serialize_address,
    serialize_fabric,
    serialize_measurement,
    serialize_order,
    serialize_saved_design,
)

router = APIRouter(prefix="/api/customer", tags=["customer"])


@router.get("/measurements")
def list_measurements(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    rows = (
        db.query(MeasurementProfile)
        .filter(MeasurementProfile.user_id == user.id)
        .order_by(MeasurementProfile.id.desc())
        .all()
    )
    return {"measurements": [serialize_measurement(r) for r in rows]}


@router.post("/measurements", status_code=201)
def save_measurement(
    payload: MeasurementPayload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = MeasurementProfile(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"measurement": serialize_measurement(row)}


@router.delete("/measurements/{measurement_id}")
def delete_measurement(
    measurement_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(MeasurementProfile)
        .filter(MeasurementProfile.id == measurement_id, MeasurementProfile.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Measurement profile not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.get("/addresses")
def list_addresses(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    rows = (
        db.query(DeliveryAddress)
        .filter(DeliveryAddress.user_id == user.id)
        .order_by(DeliveryAddress.is_default.desc(), DeliveryAddress.id.desc())
        .all()
    )
    return {"addresses": [serialize_address(r) for r in rows]}


@router.post("/addresses", status_code=201)
def create_address(
    payload: AddressPayload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if payload.is_default:
        db.query(DeliveryAddress).filter(DeliveryAddress.user_id == user.id).update(
            {"is_default": False}
        )
    row = DeliveryAddress(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"address": serialize_address(row)}


@router.delete("/addresses/{address_id}")
def delete_address(
    address_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(DeliveryAddress)
        .filter(DeliveryAddress.id == address_id, DeliveryAddress.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Address not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.get("/wishlist")
def list_wishlist(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    items = (
        db.query(WishlistItem)
        .options(joinedload(WishlistItem.fabric).joinedload(Fabric.colors), joinedload(WishlistItem.fabric).joinedload(Fabric.shop))
        .filter(WishlistItem.user_id == user.id)
        .order_by(WishlistItem.id.desc())
        .all()
    )
    return {"wishlist": [serialize_fabric(item.fabric) for item in items if item.fabric]}


@router.post("/wishlist/{fabric_id}")
def toggle_wishlist(
    fabric_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    fabric = db.get(Fabric, fabric_id)
    if not fabric:
        raise HTTPException(status_code=404, detail="Fabric not found.")
    existing = (
        db.query(WishlistItem)
        .filter(WishlistItem.user_id == user.id, WishlistItem.fabric_id == fabric_id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"wishlisted": False, "fabric_id": fabric_id}
    db.add(WishlistItem(user_id=user.id, fabric_id=fabric_id))
    db.commit()
    return {"wishlisted": True, "fabric_id": fabric_id}


@router.get("/saved-designs")
def list_saved_designs(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    rows = (
        db.query(SavedDesign)
        .filter(SavedDesign.user_id == user.id)
        .order_by(SavedDesign.id.desc())
        .all()
    )
    return {"saved_designs": [serialize_saved_design(r) for r in rows]}


@router.post("/saved-designs", status_code=201)
def create_saved_design(
    payload: SavedDesignPayload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = SavedDesign(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"saved_design": serialize_saved_design(row)}


@router.delete("/saved-designs/{design_id}")
def delete_saved_design(
    design_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(SavedDesign)
        .filter(SavedDesign.id == design_id, SavedDesign.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Saved design not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.get("/orders")
def list_customer_orders(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    orders = (
        db.query(Order)
        .options(
            joinedload(Order.shop),
            joinedload(Order.fabric),
            joinedload(Order.fabric_color),
            joinedload(Order.customer),
            joinedload(Order.timeline),
        )
        .filter(Order.customer_id == user.id)
        .order_by(Order.id.desc())
        .all()
    )
    return {"orders": [serialize_order(o) for o in orders]}
