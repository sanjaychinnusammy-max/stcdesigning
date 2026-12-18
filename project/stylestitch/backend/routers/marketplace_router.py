"""Public marketplace discovery endpoints: fabrics, shops, designs, reviews."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import (
    CLOTHING_CATEGORIES,
    EMBELLISHMENT_OPTIONS,
    FABRIC_CATEGORIES,
    ORDER_STAGES,
    DesignCatalogItem,
    Fabric,
    Review,
    TailorShop,
    User,
)
from ..pricing import EMBELLISHMENT_PRICES, GARMENT_BASE_PRICING
from ..schemas import ReviewCreateRequest
from ..serializers import serialize_design_item, serialize_fabric, serialize_review, serialize_shop

router = APIRouter(prefix="/api", tags=["marketplace"])


@router.get("/categories")
def list_categories() -> dict:
    return {
        "fabric_categories": FABRIC_CATEGORIES,
        "clothing_categories": CLOTHING_CATEGORIES,
        "embellishment_options": [
            {"name": name, "base_price": EMBELLISHMENT_PRICES.get(name, 350.0)}
            for name in EMBELLISHMENT_OPTIONS
        ],
        "garment_pricing": GARMENT_BASE_PRICING,
        "order_stages": ORDER_STAGES,
    }


@router.get("/fabrics")
def list_fabrics(
    category: str | None = Query(default=None),
    shop_id: int | None = Query(default=None),
    featured: bool | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> dict:
    q = db.query(Fabric).options(joinedload(Fabric.colors), joinedload(Fabric.shop))
    if category and category != "All":
        q = q.filter(Fabric.category == category)
    if shop_id is not None:
        q = q.filter(Fabric.shop_id == shop_id)
    if featured is not None:
        q = q.filter(Fabric.is_featured == featured)
    if search:
        term = f"%{search.strip()}%"
        q = q.filter((Fabric.name.ilike(term)) | (Fabric.description.ilike(term)))
    fabrics = q.order_by(Fabric.is_sample.asc(), Fabric.is_featured.desc(), Fabric.id.asc()).all()
    return {"fabrics": [serialize_fabric(f) for f in fabrics]}


@router.get("/fabrics/{fabric_id}")
def get_fabric(fabric_id: int, db: Session = Depends(get_db)) -> dict:
    fabric = (
        db.query(Fabric)
        .options(joinedload(Fabric.colors), joinedload(Fabric.shop))
        .filter(Fabric.id == fabric_id)
        .first()
    )
    if not fabric:
        raise HTTPException(status_code=404, detail="Fabric not found.")
    return {"fabric": serialize_fabric(fabric)}


@router.get("/shops")
def list_shops(db: Session = Depends(get_db)) -> dict:
    shops = db.query(TailorShop).order_by(TailorShop.is_sample.asc(), TailorShop.rating.desc()).all()
    return {"shops": [serialize_shop(s) for s in shops]}


@router.get("/designs")
def list_designs(category: str | None = Query(default=None), db: Session = Depends(get_db)) -> dict:
    q = db.query(DesignCatalogItem)
    if category and category != "All":
        q = q.filter(DesignCatalogItem.category == category)
    items = q.order_by(DesignCatalogItem.id.asc()).all()
    return {"designs": [serialize_design_item(item) for item in items]}


@router.get("/reviews")
def list_reviews(shop_id: int | None = Query(default=None), db: Session = Depends(get_db)) -> dict:
    q = db.query(Review).options(joinedload(Review.user), joinedload(Review.shop))
    if shop_id is not None:
        q = q.filter(Review.shop_id == shop_id)
    reviews = q.order_by(Review.created_at.desc()).all()
    return {"reviews": [serialize_review(r) for r in reviews]}


@router.post("/reviews", status_code=201)
def create_review(
    payload: ReviewCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    shop = db.get(TailorShop, payload.shop_id)
    if not shop:
        raise HTTPException(status_code=404, detail="Tailor shop not found.")

    review = Review(
        user_id=user.id,
        shop_id=shop.id,
        order_id=payload.order_id,
        rating=payload.rating,
        comment=payload.comment.strip(),
    )
    db.add(review)

    total_reviews = shop.review_count + 1
    shop.rating = round(((shop.rating * shop.review_count) + payload.rating) / total_reviews, 2)
    shop.review_count = total_reviews

    db.commit()
    db.refresh(review)
    return {"review": serialize_review(review)}
