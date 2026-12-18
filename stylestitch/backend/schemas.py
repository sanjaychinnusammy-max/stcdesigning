"""Pydantic request and response schemas for StyleStitch API."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=4, max_length=180)
    password: str = Field(min_length=6, max_length=128)
    role: str = Field(default="customer", pattern="^(customer|tailor)$")
    phone: str = Field(default="", max_length=40)
    shop_name: str | None = Field(default=None, max_length=140)
    shop_city: str | None = Field(default=None, max_length=100)
    shop_specialty: str | None = Field(default=None, max_length=180)


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(default="", max_length=40)


class MeasurementPayload(BaseModel):
    label: str = Field(min_length=1, max_length=100)
    standard_size: str = Field(default="M", max_length=16)
    shoulder: float = Field(gt=5, lt=40)
    chest: float = Field(gt=15, lt=80)
    waist: float = Field(gt=15, lt=80)
    hip: float = Field(gt=15, lt=85)
    sleeve_length: float = Field(gt=2, lt=45)
    armhole: float = Field(gt=5, lt=35)
    neck: float = Field(gt=6, lt=30)
    dress_length: float = Field(gt=10, lt=85)
    unit: str = Field(default="in", pattern="^(in|cm)$")


class AddressPayload(BaseModel):
    label: str = Field(default="Home", max_length=80)
    recipient_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=40)
    street: str = Field(min_length=3, max_length=240)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=3, max_length=30)
    is_default: bool = False


class SavedDesignPayload(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    config_json: dict[str, Any]
    ai_preview_url: str | None = None
    ai_summary: str | None = None


class QuoteRequest(BaseModel):
    fabric_id: int
    category: str
    design_catalog_id: int | None = None
    embellishments: list[str] = Field(default_factory=list)
    intensity: str = "Balanced"


class OrderCreateRequest(BaseModel):
    fabric_id: int
    fabric_color_id: int
    measurements: dict[str, Any]
    design: dict[str, Any]
    embroidery: dict[str, Any]
    custom_instructions: str = ""
    reference_image_url: str | None = None
    ai_preview_url: str | None = None
    ai_design_notes: dict[str, Any] | None = None
    delivery_address: dict[str, Any]
    payment_method: str = "UPI / Card (Demo Gateway)"


class TailorShopCreateOrUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    city: str = Field(min_length=2, max_length=100)
    specialty: str = Field(min_length=2, max_length=180)
    bio: str = ""
    base_stitching_fee: float = Field(default=950.0, ge=200.0)
    lead_time_days: int = Field(default=6, ge=2, le=30)


class FabricColorInput(BaseModel):
    color_name: str = Field(min_length=1, max_length=80)
    hex_code: str = Field(min_length=4, max_length=16)
    stock_meters: float = Field(ge=0.0)


class FabricCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    category: str
    description: str = Field(min_length=5)
    price_per_meter: float = Field(gt=0)
    image_url: str = ""
    weave_type: str = "Atelier Selection"
    colors: list[FabricColorInput] = Field(min_length=1)


class FabricColorUpdateRequest(BaseModel):
    stock_meters: float = Field(ge=0.0)
    color_name: str | None = None
    hex_code: str | None = None


class OrderDecisionRequest(BaseModel):
    decision: str = Field(pattern="^(accept|reject)$")
    note: str = ""
    estimated_delivery_date: str | None = None


class OrderStatusUpdateRequest(BaseModel):
    status: str
    note: str = ""
    estimated_delivery_date: str | None = None


class ReviewCreateRequest(BaseModel):
    shop_id: int
    order_id: int | None = None
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=1000)


class AIDesignRequest(BaseModel):
    fabric_name: str
    fabric_category: str
    color_name: str
    color_hex: str
    clothing_category: str
    design_name: str
    neck_design: str
    sleeve_design: str
    collar_style: str = "None"
    back_design: str
    front_design: str
    length: str
    fitting: str
    cuts_and_patterns: str = "Tailored Classic"
    embellishments: list[str] = Field(default_factory=list)
    embroidery_placement: str = "Neckline & Sleeves"
    embroidery_color: str = "Champagne Gold"
    embroidery_style: str = "Balanced"
    custom_instructions: str = ""
    reference_image_url: str | None = None
    generate_image: bool = False
