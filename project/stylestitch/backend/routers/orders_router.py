"""Order quoting, payment intent, order placement, and 9-stage tracking endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import (
    DesignCatalogItem,
    Fabric,
    FabricColor,
    Order,
    OrderTimelineEvent,
    TailorShop,
    User,
)
from ..pricing import calculate_order_quote
from ..schemas import OrderCreateRequest, QuoteRequest
from ..serializers import serialize_order

router = APIRouter(prefix="/api", tags=["orders"])


@router.post("/orders/estimate")
def estimate_order(payload: QuoteRequest, db: Session = Depends(get_db)) -> dict:
    fabric = db.query(Fabric).options(joinedload(Fabric.shop)).filter(Fabric.id == payload.fabric_id).first()
    if not fabric:
        raise HTTPException(status_code=404, detail="Fabric not found.")

    design_item = (
        db.get(DesignCatalogItem, payload.design_catalog_id)
        if payload.design_catalog_id is not None
        else None
    )

    quote = calculate_order_quote(
        price_per_meter=fabric.price_per_meter,
        category=payload.category,
        embellishments=payload.embellishments,
        intensity=payload.intensity,
        shop_base_fee=fabric.shop.base_stitching_fee if fabric.shop else 0.0,
        shop_lead_days=fabric.shop.lead_time_days if fabric.shop else 6,
        custom_stitching_base=design_item.base_stitching_cost if design_item else None,
        custom_meters=design_item.meters_required if design_item else None,
    )
    return {"quote": quote}


@router.post("/payments/checkout-intent")
def create_payment_intent(
    amount: float,
    method: str = "UPI / Card (Demo Gateway)",
    user: User = Depends(get_current_user),
) -> dict:
    """Integration-ready payment gateway intent endpoint (Stripe/Razorpay adapter boundary)."""
    return {
        "gateway": "stylestitch_gateway_adapter",
        "mode": "sandbox_ready",
        "intent_id": f"PAY-SS-{uuid.uuid4().hex[:8].upper()}",
        "amount": round(float(amount), 2),
        "currency": "INR",
        "method": method,
        "status": "authorized",
        "customer_email": user.email,
    }


@router.post("/orders", status_code=201)
def place_order(
    payload: OrderCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    fabric = (
        db.query(Fabric)
        .options(joinedload(Fabric.shop))
        .filter(Fabric.id == payload.fabric_id)
        .first()
    )
    if not fabric:
        raise HTTPException(status_code=404, detail="Selected fabric not found.")

    color = (
        db.query(FabricColor)
        .filter(FabricColor.id == payload.fabric_color_id, FabricColor.fabric_id == fabric.id)
        .first()
    )
    if not color:
        raise HTTPException(status_code=400, detail="Selected colour is not available for this fabric.")

    design_catalog_id = payload.design.get("design_catalog_id")
    design_item = db.get(DesignCatalogItem, design_catalog_id) if design_catalog_id else None

    category = payload.design.get("category") or "Custom Clothing"
    embellishments = list(payload.embroidery.get("embellishments") or [])
    intensity = payload.embroidery.get("style") or "Balanced"

    quote = calculate_order_quote(
        price_per_meter=fabric.price_per_meter,
        category=category,
        embellishments=embellishments,
        intensity=intensity,
        shop_base_fee=fabric.shop.base_stitching_fee if fabric.shop else 0.0,
        shop_lead_days=fabric.shop.lead_time_days if fabric.shop else 6,
        custom_stitching_base=design_item.base_stitching_cost if design_item else None,
        custom_meters=design_item.meters_required if design_item else None,
    )

    if color.stock_meters < quote["meters_required"]:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock for {color.color_name} ({color.stock_meters}m available, {quote['meters_required']}m required).",
        )

    color.stock_meters = round(color.stock_meters - quote["meters_required"], 2)

    order_num = f"SS-2026-{uuid.uuid4().hex[:6].upper()}"
    pay_ref = f"PAY-SS-{uuid.uuid4().hex[:8].upper()}"

    order = Order(
        order_number=order_num,
        customer_id=user.id,
        shop_id=fabric.shop_id,
        fabric_id=fabric.id,
        fabric_color_id=color.id,
        status="Order Placed",
        measurements_json=payload.measurements,
        design_json=payload.design,
        embroidery_json=payload.embroidery,
        custom_instructions=payload.custom_instructions.strip(),
        reference_image_url=payload.reference_image_url,
        ai_preview_url=payload.ai_preview_url,
        ai_design_notes=payload.ai_design_notes,
        fabric_cost=quote["fabric_cost"],
        stitching_cost=quote["stitching_cost"],
        customization_cost=quote["customization_cost"],
        delivery_charge=quote["delivery_charge"],
        total_price=quote["total_price"],
        estimated_delivery_date=quote["estimated_delivery_date"],
        delivery_address_json=payload.delivery_address,
        payment_status="Paid",
        payment_method=payload.payment_method,
        payment_ref=pay_ref,
    )
    db.add(order)
    db.flush()

    db.add(
        OrderTimelineEvent(
            order_id=order.id,
            stage="Order Placed",
            note=f"Order confirmed with {fabric.shop.name if fabric.shop else 'atelier'}. {quote['meters_required']}m reserved in {color.color_name}.",
            updated_by=user.name,
        )
    )
    db.commit()

    created = (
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
    return {"order": serialize_order(created)}


@router.get("/orders/{order_id}")
def get_order_detail(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.shop),
            joinedload(Order.fabric),
            joinedload(Order.fabric_color),
            joinedload(Order.customer),
            joinedload(Order.timeline),
        )
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    if user.role == "customer" and order.customer_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if user.role == "tailor":
        shop_ids = [s.id for s in db.query(TailorShop).filter(TailorShop.owner_id == user.id).all()]
        if order.shop_id not in shop_ids:
            raise HTTPException(status_code=403, detail="Access denied.")

    return {"order": serialize_order(order)}
