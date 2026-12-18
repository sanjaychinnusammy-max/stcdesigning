"""Tailor / Shop Partner Dashboard endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..auth import require_role
from ..database import get_db
from ..models import (
    FABRIC_CATEGORIES,
    ORDER_STAGES,
    Fabric,
    FabricColor,
    Order,
    OrderTimelineEvent,
    TailorShop,
    User,
)
from ..schemas import (
    FabricColorInput,
    FabricColorUpdateRequest,
    FabricCreateRequest,
    OrderDecisionRequest,
    OrderStatusUpdateRequest,
    TailorShopCreateOrUpdate,
)
from ..serializers import serialize_fabric, serialize_order, serialize_shop

router = APIRouter(prefix="/api/tailor", tags=["tailor"])


def _get_tailor_shops(db: Session, user: User) -> list[TailorShop]:
    return db.query(TailorShop).filter(TailorShop.owner_id == user.id).all()


@router.get("/shop")
def get_my_shops(
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    shops = (
        db.query(TailorShop).all()
        if user.role == "admin"
        else _get_tailor_shops(db, user)
    )
    return {"shops": [serialize_shop(s) for s in shops]}


@router.post("/shop", status_code=201)
def create_or_update_shop(
    payload: TailorShopCreateOrUpdate,
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    shop = db.query(TailorShop).filter(TailorShop.owner_id == user.id).first()
    if shop:
        shop.name = payload.name.strip()
        shop.city = payload.city.strip()
        shop.specialty = payload.specialty.strip()
        shop.bio = payload.bio.strip()
        shop.base_stitching_fee = payload.base_stitching_fee
        shop.lead_time_days = payload.lead_time_days
    else:
        shop = TailorShop(
            owner_id=user.id,
            name=payload.name.strip(),
            city=payload.city.strip(),
            specialty=payload.specialty.strip(),
            bio=payload.bio.strip(),
            base_stitching_fee=payload.base_stitching_fee,
            lead_time_days=payload.lead_time_days,
            verified=True,
            is_sample=False,
        )
        db.add(shop)
    db.commit()
    db.refresh(shop)
    return {"shop": serialize_shop(shop)}


@router.get("/fabrics")
def list_tailor_fabrics(
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    q = db.query(Fabric).options(joinedload(Fabric.colors), joinedload(Fabric.shop))
    if user.role != "admin":
        shop_ids = [s.id for s in _get_tailor_shops(db, user)]
        q = q.filter(Fabric.shop_id.in_(shop_ids or [-1]))
    fabrics = q.order_by(Fabric.id.desc()).all()
    return {"fabrics": [serialize_fabric(f) for f in fabrics]}


@router.post("/fabrics", status_code=201)
def create_tailor_fabric(
    payload: FabricCreateRequest,
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    if payload.category not in FABRIC_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Invalid fabric category. Choose from: {FABRIC_CATEGORIES}")

    shop = db.query(TailorShop).filter(TailorShop.owner_id == user.id).first()
    if not shop:
        shop = TailorShop(
            owner_id=user.id,
            name=f"{user.name}'s Atelier",
            city="Bengaluru",
            specialty="Custom Tailoring",
            verified=True,
            is_sample=False,
        )
        db.add(shop)
        db.flush()

    image_url = payload.image_url.strip() or "/assets/fabrics/designer_jacquard.svg"
    fabric = Fabric(
        shop_id=shop.id,
        name=payload.name.strip(),
        category=payload.category,
        description=payload.description.strip(),
        price_per_meter=payload.price_per_meter,
        image_url=image_url,
        weave_type=payload.weave_type.strip(),
        is_featured=False,
        is_sample=False,
    )
    db.add(fabric)
    db.flush()

    for col in payload.colors:
        db.add(
            FabricColor(
                fabric_id=fabric.id,
                color_name=col.color_name.strip(),
                hex_code=col.hex_code.strip(),
                stock_meters=col.stock_meters,
            )
        )
    db.commit()

    created = (
        db.query(Fabric)
        .options(joinedload(Fabric.colors), joinedload(Fabric.shop))
        .filter(Fabric.id == fabric.id)
        .first()
    )
    return {"fabric": serialize_fabric(created)}


@router.post("/fabrics/{fabric_id}/colors", status_code=201)
def add_fabric_color(
    fabric_id: int,
    payload: FabricColorInput,
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    fabric = db.get(Fabric, fabric_id)
    if not fabric:
        raise HTTPException(status_code=404, detail="Fabric not found.")
    if user.role != "admin":
        shop_ids = [s.id for s in _get_tailor_shops(db, user)]
        if fabric.shop_id not in shop_ids:
            raise HTTPException(status_code=403, detail="Not authorized for this fabric.")

    color = FabricColor(
        fabric_id=fabric.id,
        color_name=payload.color_name.strip(),
        hex_code=payload.hex_code.strip(),
        stock_meters=payload.stock_meters,
    )
    db.add(color)
    db.commit()
    db.refresh(fabric)
    return {"fabric": serialize_fabric(fabric)}


@router.patch("/fabrics/{fabric_id}/colors/{color_id}")
def update_fabric_color_stock(
    fabric_id: int,
    color_id: int,
    payload: FabricColorUpdateRequest,
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    color = (
        db.query(FabricColor)
        .filter(FabricColor.id == color_id, FabricColor.fabric_id == fabric_id)
        .first()
    )
    if not color:
        raise HTTPException(status_code=404, detail="Fabric colour variant not found.")
    fabric = db.get(Fabric, fabric_id)
    if user.role != "admin":
        shop_ids = [s.id for s in _get_tailor_shops(db, user)]
        if not fabric or fabric.shop_id not in shop_ids:
            raise HTTPException(status_code=403, detail="Not authorized.")

    color.stock_meters = payload.stock_meters
    if payload.color_name:
        color.color_name = payload.color_name.strip()
    if payload.hex_code:
        color.hex_code = payload.hex_code.strip()
    db.commit()
    return {"updated": True, "stock_meters": color.stock_meters}


@router.get("/orders")
def list_tailor_orders(
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    q = db.query(Order).options(
        joinedload(Order.shop),
        joinedload(Order.fabric),
        joinedload(Order.fabric_color),
        joinedload(Order.customer),
        joinedload(Order.timeline),
    )
    if user.role != "admin":
        shop_ids = [s.id for s in _get_tailor_shops(db, user)]
        q = q.filter(Order.shop_id.in_(shop_ids or [-1]))
    orders = q.order_by(Order.id.desc()).all()
    return {"orders": [serialize_order(o) for o in orders]}


@router.post("/orders/{order_id}/decision")
def decide_order(
    order_id: int,
    payload: OrderDecisionRequest,
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    order = db.query(Order).options(joinedload(Order.shop)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if user.role != "admin":
        shop_ids = [s.id for s in _get_tailor_shops(db, user)]
        if order.shop_id not in shop_ids:
            raise HTTPException(status_code=403, detail="Not authorized for this order.")

    new_stage = "Order Accepted" if payload.decision == "accept" else "Rejected"
    order.status = new_stage
    if payload.estimated_delivery_date:
        order.estimated_delivery_date = payload.estimated_delivery_date
    if payload.decision == "reject":
        order.payment_status = "Refund Initiated"

    db.add(
        OrderTimelineEvent(
            order_id=order.id,
            stage=new_stage,
            note=payload.note.strip() or (
                "Atelier accepted order and scheduled cutting."
                if payload.decision == "accept"
                else "Atelier declined order; refund initiated."
            ),
            updated_by=order.shop.name if order.shop else user.name,
        )
    )
    db.commit()
    db.refresh(order)
    return {"order": serialize_order(order)}


@router.patch("/orders/{order_id}/status")
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdateRequest,
    user: User = Depends(require_role("tailor", "admin")),
    db: Session = Depends(get_db),
) -> dict:
    if payload.status not in ORDER_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage. Must be one of: {ORDER_STAGES}")

    order = db.query(Order).options(joinedload(Order.shop)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if user.role != "admin":
        shop_ids = [s.id for s in _get_tailor_shops(db, user)]
        if order.shop_id not in shop_ids:
            raise HTTPException(status_code=403, detail="Not authorized for this order.")

    order.status = payload.status
    if payload.estimated_delivery_date:
        order.estimated_delivery_date = payload.estimated_delivery_date

    db.add(
        OrderTimelineEvent(
            order_id=order.id,
            stage=payload.status,
            note=payload.note.strip() or f"Order moved to stage: {payload.status}.",
            updated_by=order.shop.name if order.shop else user.name,
        )
    )
    db.commit()

    updated = (
        db.query(Order)
        .options(
            joinedload(Order.shop),
            joinedload(Order.fabric),
            joinedload(Order.fabric_color),
            joinedload(Order.customer),
            joinedload(Order.timeline),
        )
        .filter(Order.id == order.id)
        .first()
    )
    return {"order": serialize_order(updated)}
