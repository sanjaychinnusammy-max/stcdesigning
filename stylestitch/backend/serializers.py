"""Serialization helpers for StyleStitch ORM models."""

from __future__ import annotations

from typing import Any

from .models import (
    DeliveryAddress,
    DesignCatalogItem,
    Fabric,
    MeasurementProfile,
    Order,
    Review,
    SavedDesign,
    TailorShop,
    User,
)


def serialize_user(user: User) -> dict[str, Any]:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "phone": user.phone,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def serialize_shop(shop: TailorShop) -> dict[str, Any]:
    return {
        "id": shop.id,
        "owner_id": shop.owner_id,
        "name": shop.name,
        "city": shop.city,
        "specialty": shop.specialty,
        "bio": shop.bio,
        "rating": round(float(shop.rating), 1),
        "review_count": shop.review_count,
        "base_stitching_fee": shop.base_stitching_fee,
        "lead_time_days": shop.lead_time_days,
        "verified": shop.verified,
        "is_sample": shop.is_sample,
        "created_at": shop.created_at.isoformat() if shop.created_at else None,
    }


def serialize_fabric(fabric: Fabric) -> dict[str, Any]:
    colors = [
        {
            "id": c.id,
            "fabric_id": c.fabric_id,
            "color_name": c.color_name,
            "hex_code": c.hex_code,
            "stock_meters": round(float(c.stock_meters), 2),
        }
        for c in fabric.colors
    ]
    total_stock = round(sum(c["stock_meters"] for c in colors), 2)
    return {
        "id": fabric.id,
        "shop_id": fabric.shop_id,
        "shop_name": fabric.shop.name if fabric.shop else "Atelier",
        "shop_city": fabric.shop.city if fabric.shop else "",
        "shop_rating": round(float(fabric.shop.rating), 1) if fabric.shop else 4.8,
        "shop_lead_time_days": fabric.shop.lead_time_days if fabric.shop else 6,
        "shop_base_fee": fabric.shop.base_stitching_fee if fabric.shop else 900.0,
        "name": fabric.name,
        "category": fabric.category,
        "description": fabric.description,
        "price_per_meter": fabric.price_per_meter,
        "image_url": fabric.image_url,
        "weave_type": fabric.weave_type,
        "is_featured": fabric.is_featured,
        "is_sample": fabric.is_sample,
        "total_stock_meters": total_stock,
        "colors": colors,
    }


def serialize_design_item(item: DesignCatalogItem) -> dict[str, Any]:
    return {
        "id": item.id,
        "category": item.category,
        "name": item.name,
        "description": item.description,
        "default_neck": item.default_neck,
        "default_sleeve": item.default_sleeve,
        "default_collar": item.default_collar,
        "default_back": item.default_back,
        "default_front": item.default_front,
        "default_length": item.default_length,
        "default_fitting": item.default_fitting,
        "base_stitching_cost": item.base_stitching_cost,
        "meters_required": item.meters_required,
        "svg_variant": item.svg_variant,
        "is_sample": item.is_sample,
    }


def serialize_measurement(m: MeasurementProfile) -> dict[str, Any]:
    return {
        "id": m.id,
        "label": m.label,
        "standard_size": m.standard_size,
        "shoulder": m.shoulder,
        "chest": m.chest,
        "waist": m.waist,
        "hip": m.hip,
        "sleeve_length": m.sleeve_length,
        "armhole": m.armhole,
        "neck": m.neck,
        "dress_length": m.dress_length,
        "unit": m.unit,
    }


def serialize_address(addr: DeliveryAddress) -> dict[str, Any]:
    return {
        "id": addr.id,
        "label": addr.label,
        "recipient_name": addr.recipient_name,
        "phone": addr.phone,
        "street": addr.street,
        "city": addr.city,
        "state": addr.state,
        "postal_code": addr.postal_code,
        "is_default": addr.is_default,
    }


def serialize_saved_design(d: SavedDesign) -> dict[str, Any]:
    return {
        "id": d.id,
        "title": d.title,
        "config_json": d.config_json,
        "ai_preview_url": d.ai_preview_url,
        "ai_summary": d.ai_summary,
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }


def serialize_order(order: Order) -> dict[str, Any]:
    return {
        "id": order.id,
        "order_number": order.order_number,
        "customer_id": order.customer_id,
        "customer_name": order.customer.name if order.customer else "",
        "customer_email": order.customer.email if order.customer else "",
        "shop_id": order.shop_id,
        "shop_name": order.shop.name if order.shop else "",
        "shop_city": order.shop.city if order.shop else "",
        "fabric_id": order.fabric_id,
        "fabric_name": order.fabric.name if order.fabric else "",
        "fabric_category": order.fabric.category if order.fabric else "",
        "fabric_image_url": order.fabric.image_url if order.fabric else "",
        "fabric_color_id": order.fabric_color_id,
        "color_name": order.fabric_color.color_name if order.fabric_color else "",
        "color_hex": order.fabric_color.hex_code if order.fabric_color else "#C9A45C",
        "status": order.status,
        "measurements": order.measurements_json,
        "design": order.design_json,
        "embroidery": order.embroidery_json,
        "custom_instructions": order.custom_instructions,
        "reference_image_url": order.reference_image_url,
        "ai_preview_url": order.ai_preview_url,
        "ai_design_notes": order.ai_design_notes,
        "fabric_cost": order.fabric_cost,
        "stitching_cost": order.stitching_cost,
        "customization_cost": order.customization_cost,
        "delivery_charge": order.delivery_charge,
        "total_price": order.total_price,
        "estimated_delivery_date": order.estimated_delivery_date,
        "delivery_address": order.delivery_address_json,
        "payment_status": order.payment_status,
        "payment_method": order.payment_method,
        "payment_ref": order.payment_ref,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "updated_at": order.updated_at.isoformat() if order.updated_at else None,
        "timeline": [
            {
                "id": ev.id,
                "stage": ev.stage,
                "note": ev.note,
                "updated_by": ev.updated_by,
                "created_at": ev.created_at.isoformat() if ev.created_at else None,
            }
            for ev in order.timeline
        ],
    }


def serialize_review(review: Review) -> dict[str, Any]:
    return {
        "id": review.id,
        "user_id": review.user_id,
        "user_name": review.user.name if review.user else "Customer",
        "shop_id": review.shop_id,
        "shop_name": review.shop.name if review.shop else "",
        "order_id": review.order_id,
        "rating": review.rating,
        "comment": review.comment,
        "created_at": review.created_at.isoformat() if review.created_at else None,
    }
