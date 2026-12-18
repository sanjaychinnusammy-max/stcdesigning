"""Pricing and delivery estimation engine for StyleStitch custom orders."""

from __future__ import annotations

from datetime import date, timedelta

GARMENT_BASE_PRICING: dict[str, dict[str, float]] = {
    "Saree Blouse": {"meters": 1.1, "stitching": 950.0, "extra_days": 0},
    "Normal Blouse": {"meters": 1.0, "stitching": 750.0, "extra_days": 0},
    "Designer Blouse": {"meters": 1.25, "stitching": 1450.0, "extra_days": 2},
    "Chudidhar": {"meters": 3.5, "stitching": 1650.0, "extra_days": 2},
    "Kurti": {"meters": 2.4, "stitching": 1150.0, "extra_days": 1},
    "Shirt": {"meters": 2.1, "stitching": 1200.0, "extra_days": 1},
    "Pants": {"meters": 1.6, "stitching": 1100.0, "extra_days": 1},
    "Long Dress": {"meters": 3.8, "stitching": 2250.0, "extra_days": 3},
    "Jacket": {"meters": 2.5, "stitching": 2650.0, "extra_days": 3},
    "Custom Clothing": {"meters": 2.8, "stitching": 1950.0, "extra_days": 3},
}

EMBELLISHMENT_PRICES: dict[str, float] = {
    "Zari Work": 780.0,
    "Hand Embroidery": 950.0,
    "Machine Embroidery": 450.0,
    "Lace Work": 320.0,
    "Border Design": 380.0,
    "Buttons": 150.0,
    "Hooks and Clips": 110.0,
    "Beads": 540.0,
    "Mirror Work": 620.0,
    "Decorative Patterns": 490.0,
}

INTENSITY_MULTIPLIER: dict[str, float] = {
    "Minimal": 0.75,
    "Balanced": 1.0,
    "Bridal / Couture": 1.55,
}


def calculate_order_quote(
    *,
    price_per_meter: float,
    category: str,
    embellishments: list[str],
    intensity: str = "Balanced",
    shop_base_fee: float = 0.0,
    shop_lead_days: int = 6,
    custom_stitching_base: float | None = None,
    custom_meters: float | None = None,
) -> dict:
    """Compute itemized fabric, stitching, customization, delivery, and ETA."""
    spec = GARMENT_BASE_PRICING.get(category, GARMENT_BASE_PRICING["Custom Clothing"])
    meters_used = round(float(custom_meters if custom_meters is not None else spec["meters"]), 2)
    fabric_cost = round(price_per_meter * meters_used, 2)

    base_stitch = float(custom_stitching_base if custom_stitching_base is not None else spec["stitching"])
    stitching_cost = round(base_stitch + (shop_base_fee * 0.15), 2)

    mult = INTENSITY_MULTIPLIER.get(intensity, 1.0)
    raw_emb = sum(EMBELLISHMENT_PRICES.get(item, 350.0) for item in embellishments)
    customization_cost = round(raw_emb * mult, 2)

    subtotal = fabric_cost + stitching_cost + customization_cost
    delivery_charge = 0.0 if subtotal >= 3500.0 else 120.0
    total_price = round(subtotal + delivery_charge, 2)

    emb_days = 2 if len(embellishments) >= 2 or intensity == "Bridal / Couture" else (1 if embellishments else 0)
    total_days = max(3, int(shop_lead_days + spec["extra_days"] + emb_days))
    eta = (date.today() + timedelta(days=total_days)).isoformat()

    return {
        "meters_required": meters_used,
        "fabric_cost": fabric_cost,
        "stitching_cost": stitching_cost,
        "customization_cost": customization_cost,
        "delivery_charge": delivery_charge,
        "total_price": total_price,
        "estimated_days": total_days,
        "estimated_delivery_date": eta,
    }
