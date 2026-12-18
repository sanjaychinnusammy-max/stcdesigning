"""ORM models for StyleStitch custom tailoring marketplace."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


ORDER_STAGES = [
    "Order Placed",
    "Order Accepted",
    "Fabric Prepared",
    "Cutting Started",
    "Stitching in Progress",
    "Embroidery in Progress",
    "Quality Check",
    "Ready for Delivery",
    "Delivered",
]

FABRIC_CATEGORIES = [
    "Cotton",
    "Silk",
    "Satin",
    "Linen",
    "Georgette",
    "Velvet",
    "Chiffon",
    "Designer Fabrics",
]

CLOTHING_CATEGORIES = [
    "Saree Blouse",
    "Normal Blouse",
    "Designer Blouse",
    "Chudidhar",
    "Kurti",
    "Shirt",
    "Pants",
    "Long Dress",
    "Jacket",
    "Custom Clothing",
]

EMBELLISHMENT_OPTIONS = [
    "Zari Work",
    "Hand Embroidery",
    "Machine Embroidery",
    "Lace Work",
    "Border Design",
    "Buttons",
    "Hooks and Clips",
    "Beads",
    "Mirror Work",
    "Decorative Patterns",
]


class User(Base):
    """Customer, tailor shop owner, or platform administrator."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(30), default="customer", nullable=False)
    phone: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    measurements: Mapped[list[MeasurementProfile]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    addresses: Mapped[list[DeliveryAddress]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    saved_designs: Mapped[list[SavedDesign]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    wishlist_items: Mapped[list[WishlistItem]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    shops: Mapped[list[TailorShop]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )


class MeasurementProfile(Base):
    """Saved body measurements for a customer."""

    __tablename__ = "measurement_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label: Mapped[str] = mapped_column(String(100), nullable=False)
    standard_size: Mapped[str] = mapped_column(String(16), default="M", nullable=False)
    shoulder: Mapped[float] = mapped_column(Float, nullable=False)
    chest: Mapped[float] = mapped_column(Float, nullable=False)
    waist: Mapped[float] = mapped_column(Float, nullable=False)
    hip: Mapped[float] = mapped_column(Float, nullable=False)
    sleeve_length: Mapped[float] = mapped_column(Float, nullable=False)
    armhole: Mapped[float] = mapped_column(Float, nullable=False)
    neck: Mapped[float] = mapped_column(Float, nullable=False)
    dress_length: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(10), default="in", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="measurements")


class DeliveryAddress(Base):
    """Customer delivery address."""

    __tablename__ = "delivery_addresses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label: Mapped[str] = mapped_column(String(80), default="Home", nullable=False)
    recipient_name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(40), nullable=False)
    street: Mapped[str] = mapped_column(String(240), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(30), nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    user: Mapped[User] = relationship(back_populates="addresses")


class TailorShop(Base):
    """Partner tailoring boutique / atelier."""

    __tablename__ = "tailor_shops"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    specialty: Mapped[str] = mapped_column(String(180), nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    rating: Mapped[float] = mapped_column(Float, default=4.8, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    base_stitching_fee: Mapped[float] = mapped_column(Float, default=950.0, nullable=False)
    lead_time_days: Mapped[int] = mapped_column(Integer, default=6, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    owner: Mapped[User | None] = relationship(back_populates="shops")
    fabrics: Mapped[list[Fabric]] = relationship(back_populates="shop", cascade="all, delete-orphan")


class Fabric(Base):
    """Fabric listing offered by a tailoring shop."""

    __tablename__ = "fabrics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    shop_id: Mapped[int] = mapped_column(ForeignKey("tailor_shops.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    price_per_meter: Mapped[float] = mapped_column(Float, nullable=False)
    image_url: Mapped[str] = mapped_column(String(300), nullable=False)
    weave_type: Mapped[str] = mapped_column(String(80), default="Handloom Weave", nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    shop: Mapped[TailorShop] = relationship(back_populates="fabrics")
    colors: Mapped[list[FabricColor]] = relationship(
        back_populates="fabric", cascade="all, delete-orphan"
    )


class FabricColor(Base):
    """Available colour variant and meter stock for a fabric."""

    __tablename__ = "fabric_colors"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    fabric_id: Mapped[int] = mapped_column(ForeignKey("fabrics.id", ondelete="CASCADE"), nullable=False)
    color_name: Mapped[str] = mapped_column(String(80), nullable=False)
    hex_code: Mapped[str] = mapped_column(String(16), nullable=False)
    stock_meters: Mapped[float] = mapped_column(Float, default=20.0, nullable=False)

    fabric: Mapped[Fabric] = relationship(back_populates="colors")


class DesignCatalogItem(Base):
    """Visual reference designs per clothing category."""

    __tablename__ = "design_catalog"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    category: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    default_neck: Mapped[str] = mapped_column(String(80), nullable=False)
    default_sleeve: Mapped[str] = mapped_column(String(80), nullable=False)
    default_collar: Mapped[str] = mapped_column(String(80), default="None", nullable=False)
    default_back: Mapped[str] = mapped_column(String(80), nullable=False)
    default_front: Mapped[str] = mapped_column(String(80), nullable=False)
    default_length: Mapped[str] = mapped_column(String(80), nullable=False)
    default_fitting: Mapped[str] = mapped_column(String(80), nullable=False)
    base_stitching_cost: Mapped[float] = mapped_column(Float, default=1100.0, nullable=False)
    meters_required: Mapped[float] = mapped_column(Float, default=2.2, nullable=False)
    svg_variant: Mapped[str] = mapped_column(String(60), default="classic", nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SavedDesign(Base):
    """Customer saved customization configuration + optional AI preview."""

    __tablename__ = "saved_designs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    config_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    ai_preview_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="saved_designs")


class WishlistItem(Base):
    """Customer wishlisted fabric."""

    __tablename__ = "wishlist_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    fabric_id: Mapped[int] = mapped_column(ForeignKey("fabrics.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="wishlist_items")
    fabric: Mapped[Fabric] = relationship()


class Order(Base):
    """Custom tailoring order placed by a customer with a tailoring shop."""

    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_number: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    customer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    shop_id: Mapped[int] = mapped_column(ForeignKey("tailor_shops.id", ondelete="CASCADE"), nullable=False)
    fabric_id: Mapped[int] = mapped_column(ForeignKey("fabrics.id", ondelete="RESTRICT"), nullable=False)
    fabric_color_id: Mapped[int] = mapped_column(
        ForeignKey("fabric_colors.id", ondelete="RESTRICT"), nullable=False
    )

    status: Mapped[str] = mapped_column(String(50), default="Order Placed", index=True, nullable=False)
    measurements_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    design_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    embroidery_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    custom_instructions: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reference_image_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    ai_preview_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    ai_design_notes: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    fabric_cost: Mapped[float] = mapped_column(Float, nullable=False)
    stitching_cost: Mapped[float] = mapped_column(Float, nullable=False)
    customization_cost: Mapped[float] = mapped_column(Float, nullable=False)
    delivery_charge: Mapped[float] = mapped_column(Float, nullable=False)
    total_price: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_delivery_date: Mapped[str] = mapped_column(String(32), nullable=False)

    delivery_address_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    payment_status: Mapped[str] = mapped_column(String(40), default="Authorized", nullable=False)
    payment_method: Mapped[str] = mapped_column(String(40), default="UPI / Card (Demo Gateway)", nullable=False)
    payment_ref: Mapped[str] = mapped_column(String(80), nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    customer: Mapped[User] = relationship(foreign_keys=[customer_id])
    shop: Mapped[TailorShop] = relationship()
    fabric: Mapped[Fabric] = relationship()
    fabric_color: Mapped[FabricColor] = relationship()
    timeline: Mapped[list[OrderTimelineEvent]] = relationship(
        back_populates="order", cascade="all, delete-orphan", order_by="OrderTimelineEvent.id"
    )


class OrderTimelineEvent(Base):
    """Audit trail of 9-stage tailoring order progression."""

    __tablename__ = "order_timeline"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    stage: Mapped[str] = mapped_column(String(60), nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_by: Mapped[str] = mapped_column(String(120), default="System", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    order: Mapped[Order] = relationship(back_populates="timeline")


class Review(Base):
    """Customer review for a tailoring shop or completed garment."""

    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    shop_id: Mapped[int] = mapped_column(ForeignKey("tailor_shops.id", ondelete="CASCADE"), nullable=False)
    order_id: Mapped[int | None] = mapped_column(ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship()
    shop: Mapped[TailorShop] = relationship()
