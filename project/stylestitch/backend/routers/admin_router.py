"""Platform Administrator Dashboard endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ..auth import require_role
from ..database import get_db
from ..models import (
    CLOTHING_CATEGORIES,
    FABRIC_CATEGORIES,
    ORDER_STAGES,
    Fabric,
    Order,
    Review,
    TailorShop,
    User,
)
from ..serializers import (
    serialize_fabric,
    serialize_order,
    serialize_review,
    serialize_shop,
    serialize_user,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/overview")
def admin_overview(
    _: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
) -> dict:
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_customers = db.query(func.count(User.id)).filter(User.role == "customer").scalar() or 0
    total_tailors = db.query(func.count(User.id)).filter(User.role == "tailor").scalar() or 0
    total_shops = db.query(func.count(TailorShop.id)).scalar() or 0
    live_shops = db.query(func.count(TailorShop.id)).filter(TailorShop.is_sample.is_(False)).scalar() or 0
    total_fabrics = db.query(func.count(Fabric.id)).scalar() or 0
    live_fabrics = db.query(func.count(Fabric.id)).filter(Fabric.is_sample.is_(False)).scalar() or 0
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_revenue = db.query(func.coalesce(func.sum(Order.total_price), 0.0)).scalar() or 0.0
    total_reviews = db.query(func.count(Review.id)).scalar() or 0

    stage_rows = db.query(Order.status, func.count(Order.id)).group_by(Order.status).all()
    stage_breakdown = {stage: 0 for stage in ORDER_STAGES}
    for stage, count in stage_rows:
        stage_breakdown[stage] = count

    return {
        "metrics": {
            "total_users": total_users,
            "total_customers": total_customers,
            "total_tailors": total_tailors,
            "total_shops": total_shops,
            "live_shops": live_shops,
            "total_fabrics": total_fabrics,
            "live_fabrics": live_fabrics,
            "total_orders": total_orders,
            "total_revenue": round(float(total_revenue), 2),
            "total_reviews": total_reviews,
        },
        "stage_breakdown": stage_breakdown,
        "categories": {
            "fabric_categories": FABRIC_CATEGORIES,
            "clothing_categories": CLOTHING_CATEGORIES,
        },
    }


@router.get("/users")
def admin_users(_: User = Depends(require_role("admin")), db: Session = Depends(get_db)) -> dict:
    users = db.query(User).order_by(User.id.desc()).all()
    return {"users": [serialize_user(u) for u in users]}


@router.get("/shops")
def admin_shops(_: User = Depends(require_role("admin")), db: Session = Depends(get_db)) -> dict:
    shops = db.query(TailorShop).order_by(TailorShop.id.desc()).all()
    return {"shops": [serialize_shop(s) for s in shops]}


@router.patch("/shops/{shop_id}/verify")
def admin_toggle_shop_verify(
    shop_id: int,
    _: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
) -> dict:
    shop = db.get(TailorShop, shop_id)
    if not shop:
        raise HTTPException(status_code=404, detail="Shop not found.")
    shop.verified = not shop.verified
    db.commit()
    db.refresh(shop)
    return {"shop": serialize_shop(shop)}


@router.get("/fabrics")
def admin_fabrics(_: User = Depends(require_role("admin")), db: Session = Depends(get_db)) -> dict:
    fabrics = (
        db.query(Fabric)
        .options(joinedload(Fabric.colors), joinedload(Fabric.shop))
        .order_by(Fabric.id.desc())
        .all()
    )
    return {"fabrics": [serialize_fabric(f) for f in fabrics]}


@router.get("/orders")
def admin_orders(_: User = Depends(require_role("admin")), db: Session = Depends(get_db)) -> dict:
    orders = (
        db.query(Order)
        .options(
            joinedload(Order.shop),
            joinedload(Order.fabric),
            joinedload(Order.fabric_color),
            joinedload(Order.customer),
            joinedload(Order.timeline),
        )
        .order_by(Order.id.desc())
        .all()
    )
    return {"orders": [serialize_order(o) for o in orders]}


@router.get("/reviews")
def admin_reviews(_: User = Depends(require_role("admin")), db: Session = Depends(get_db)) -> dict:
    reviews = (
        db.query(Review)
        .options(joinedload(Review.user), joinedload(Review.shop))
        .order_by(Review.id.desc())
        .all()
    )
    return {"reviews": [serialize_review(r) for r in reviews]}


@router.delete("/reviews/{review_id}")
def admin_delete_review(
    review_id: int,
    _: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
) -> dict:
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found.")
    db.delete(review)
    db.commit()
    return {"deleted": True}
