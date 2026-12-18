"""Sample data & luxury fabric artwork generator for StyleStitch."""

from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy.orm import Session

from .auth import hash_password
from .config import FABRIC_ASSET_DIR
from .models import (
    DeliveryAddress,
    DesignCatalogItem,
    Fabric,
    FabricColor,
    MeasurementProfile,
    Order,
    OrderTimelineEvent,
    Review,
    TailorShop,
    User,
)


def _write_fabric_svg(filename: str, title: str, subtitle: str, base_hex: str, accent_hex: str, pattern: str) -> str:
    """Create a rich, woven-texture SVG artwork for fabric marketplace cards."""
    if pattern == "zari":
        motif = f"""
        <pattern id="weave" width="48" height="48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill="{base_hex}"/>
          <path d="M0 24 L24 0 L48 24 L24 48 Z" fill="none" stroke="{accent_hex}" stroke-width="1.2" opacity="0.55"/>
          <circle cx="24" cy="24" r="4" fill="{accent_hex}" opacity="0.65"/>
        </pattern>"""
    elif pattern == "satin":
        motif = f"""
        <linearGradient id="weave" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="{base_hex}"/>
          <stop offset="42%" stop-color="{accent_hex}" stop-opacity="0.45"/>
          <stop offset="70%" stop-color="{base_hex}"/>
          <stop offset="100%" stop-color="#0B0B0D" stop-opacity="0.35"/>
        </linearGradient>"""
    elif pattern == "linen":
        motif = f"""
        <pattern id="weave" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="{base_hex}"/>
          <path d="M0 7 H14 M7 0 V14" stroke="{accent_hex}" stroke-width="0.9" opacity="0.35"/>
        </pattern>"""
    elif pattern == "velvet":
        motif = f"""
        <radialGradient id="weave" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stop-color="{accent_hex}" stop-opacity="0.55"/>
          <stop offset="55%" stop-color="{base_hex}"/>
          <stop offset="100%" stop-color="#060608"/>
        </radialGradient>"""
    else:
        motif = f"""
        <pattern id="weave" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="{base_hex}"/>
          <path d="M0 12 Q6 6 12 12 T24 12" fill="none" stroke="{accent_hex}" stroke-width="1" opacity="0.45"/>
          <circle cx="6" cy="6" r="1.2" fill="{accent_hex}" opacity="0.4"/>
        </pattern>"""

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <defs>
    {motif}
    <linearGradient id="drape" x1="0%" y1="0%" x2="100%" y2="25%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="30%" stop-color="#000000" stop-opacity="0.18"/>
      <stop offset="60%" stop-color="#ffffff" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.38"/>
    </linearGradient>
  </defs>
  <rect width="640" height="420" fill="url(#weave)"/>
  <rect width="640" height="420" fill="url(#drape)"/>
  <path d="M0 85 Q180 125 360 72 T640 95 L640 420 L0 420 Z" fill="#000000" opacity="0.12"/>
  <path d="M0 190 Q210 150 420 215 T640 185 L640 420 L0 420 Z" fill="#ffffff" opacity="0.06"/>
  <rect x="28" y="314" width="584" height="80" rx="14" fill="#0B0B0D" opacity="0.72"/>
  <rect x="28" y="314" width="584" height="80" rx="14" fill="none" stroke="#C9A45C" stroke-width="1.2" opacity="0.65"/>
  <text x="52" y="348" font-family="Georgia, serif" font-size="24" fill="#FAF8F5" letter-spacing="0.5">{title}</text>
  <text x="52" y="375" font-family="Arial, sans-serif" font-size="13" fill="#E5C98B" letter-spacing="1.6">{subtitle.upper()}</text>
</svg>"""
    path = FABRIC_ASSET_DIR / filename
    path.write_text(svg, encoding="utf-8")
    return f"/assets/fabrics/{filename}"


DESIGN_SPECS = [
    ("Saree Blouse", "Princess-Cut Boat Neck Blouse", "Sculpted princess seams with wide boat neckline and subtle keyhole back.", "Boat Neck", "Elbow Length", "None", "Keyhole Tie-Back", "Princess Darted", "Cropped (14.5 in)", "Tailored Fitted", 1050.0, 1.1, "blouse_princess"),
    ("Saree Blouse", "Temple Border Puffed Sleeve Blouse", "Traditional heritage blouse with structured puffed sleeves and deep U-back.", "Sweetheart", "Puffed Heritage", "None", "Deep U-Back with Dori", "Classic Darted", "Standard (14 in)", "Structured Fit", 1150.0, 1.2, "blouse_puff"),
    ("Normal Blouse", "Everyday Classic Round-Neck Blouse", "Clean breathable everyday saree blouse with neat piping and comfortable armholes.", "Classic Round", "Short Cap", "None", "Mid U-Back", "Front Hook Placket", "Standard (14 in)", "Comfort Regular", 750.0, 1.0, "blouse_classic"),
    ("Normal Blouse", "Square-Neck Tailored Workwear Blouse", " Crisp square-cut everyday blouse with darted waist and concealed side zip.", "Square Neckline", "Elbow Length", "None", "Covered Zip Back", "Princess Darted", "Standard (14 in)", "Tailored Fitted", 820.0, 1.05, "blouse_square"),
    ("Designer Blouse", "Corset-Inspired Illusion Bridal Blouse", "Couture boned silhouette with sheer illusion yoke and sculpted sweetheart front.", "Sweetheart", "Sleeveless", "None", "Sheer Buttoned Back", "Corset Boned", "Cropped (14.5 in)", "Sculpted Couture", 1650.0, 1.3, "blouse_designer"),
    ("Designer Blouse", "Royal High-Neck Zari Cape Blouse", "Regal mandarin-collar couture blouse with sheer embellished sleeve panels.", "Mandarin Notch", "Three-Quarter Fitted", "Stand Band", "Keyhole Tie-Back", "Embroidered Yoke", "Cropped (14.5 in)", "Sculpted Couture", 1780.0, 1.35, "blouse_cape"),
    ("Chudidhar", "Anarkali Flared Chudidhar Ensemble", "Graceful 16-panel flared kurta paired with fitted gathered churidar trousers.", "Mandarin Notch", "Three-Quarter Fitted", "Stand Band", "Covered Zip Back", "Embroidered Yoke", "Knee-to-Calf (44 in)", "Flared A-Line", 1750.0, 3.6, "chudidhar"),
    ("Chudidhar", "Classic Straight-Cut Festive Chudidhar", "Tailored knee-length kameez with sculpted sweetheart neck and tapered churidar.", "Sweetheart", "Elbow Length", "None", "Deep U-Back with Dori", "Princess Darted", "Mid-Thigh / Knee (40 in)", "Tailored Fitted", 1550.0, 3.4, "chudidhar_straight"),
    ("Kurti", "Architectural Straight-Cut Kurti", "Crisp side-slit straight kurti with refined collar placket and clean French seams.", "Keyhole Mandarin", "Three-Quarter Fitted", "Mandarin Collar", "Split Box-Pleat Yoke", "Front Hook Placket", "Mid-Thigh / Knee (40 in)", "Comfort Regular", 1150.0, 2.4, "kurti"),
    ("Kurti", "A-Line Kalidar Heritage Kurti", "Flared panel kurti with deep V-neck border embroidery and fluid hemline.", "Deep V-Neck", "Bishop Draped", "None", "Keyhole Tie-Back", "Embroidered Yoke", "Knee-to-Calf (44 in)", "Flared A-Line", 1320.0, 2.7, "kurti_aline"),
    ("Shirt", "Savile Bespoke Dress Shirt", "Precision-cut tailored shirt with fused French cuffs, split yoke, and concealed placket.", "Notch Lapel", "Full French Cuff", "Semi-Spread Collar", "Split Box-Pleat Yoke", "Concealed Placket", "Hip Length (28 in)", "Slim Tailored", 1250.0, 2.2, "shirt"),
    ("Shirt", "Mandarin Resort Linen Shirt", "Relaxed luxury band-collar shirt with rolled cuff tabs and mother-of-pearl buttons.", "Keyhole Mandarin", "Three-Quarter Fitted", "Mandarin Collar", "Split Box-Pleat Yoke", "Concealed Placket", "Hip Length (28 in)", "Comfort Regular", 1180.0, 2.1, "shirt_mandarin"),
    ("Pants", "High-Waist Pleated Atelier Trousers", "Crisp tailored straight-leg trousers with double front pleats and invisible side tabs.", "Square Neckline", "Sleeveless", "Stand Band", "Covered Zip Back", "Double Pleated", "Full Ankle (39 in)", "Slim Tailored", 1150.0, 1.7, "pants"),
    ("Pants", "Wide-Leg Palazzo Atelier Pants", "Fluid wide-leg tailored trousers with structured waistband and side-seam pockets.", "Classic Round", "Sleeveless", "None", "Covered Zip Back", "Double Pleated", "Full Ankle (39 in)", "Fluid Couture", 1220.0, 2.1, "pants_palazzo"),
    ("Long Dress", "Atelier Draped Column Gown", "Floor-grazing bias-inspired column dress with sculpted waist and dramatic drape.", "Square Neckline", "Bishop Draped", "None", "Low Draped V-Back", "Princess Darted", "Floor Length (56 in)", "Fluid Couture", 2350.0, 3.9, "long_dress"),
    ("Long Dress", "Empire-Waist Flared Evening Maxi", "Romantic sweetheart-bodice gown with softly gathered floor-length skirt.", "Sweetheart", "Puffed Heritage", "None", "Deep U-Back with Dori", "Corset Boned", "Floor Length (56 in)", "Flared A-Line", 2490.0, 4.2, "long_dress_maxi"),
    ("Jacket", "Nehru & Structured Atelier Blazer", "Half-canvassed bespoke jacket with sharp lapel or mandarin stand collar and silk lining.", "Notch Lapel", "Two-Piece Tailored", "Structured Lapel", "Center Vent Back", "Single-Breasted 2-Button", "Hip Length (28 in)", "Structured Slim", 2750.0, 2.6, "jacket"),
    ("Jacket", "Cropped Heritage Bandhgala Jacket", "Architectural embroidered bandhgala jacket tailored for ceremonial layering.", "Mandarin Notch", "Two-Piece Tailored", "Mandarin Collar", "Center Vent Back", "Single-Breasted 2-Button", "Cropped (14.5 in)", "Tailored Fitted", 2890.0, 2.3, "jacket_bandhgala"),
    ("Custom Clothing", "Bespoke Runway Two-Piece Co-ord", "Custom-engineered silhouette built from your uploaded reference photo and exact fit notes.", "Deep V-Neck", "Bishop Draped", "Stand Band", "Covered Zip Back", "Princess Darted", "Knee-to-Calf (44 in)", "Sculpted Couture", 2100.0, 2.9, "custom"),
    ("Custom Clothing", "Bespoke Heritage Fusion Ensemble", "Custom pattern-drafted outfit combining traditional handloom drape with modern tailoring.", "Boat Neck", "Three-Quarter Fitted", "None", "Keyhole Tie-Back", "Embroidered Yoke", "Floor Length (56 in)", "Fluid Couture", 2280.0, 3.2, "custom_fusion"),
]


def _ensure_design_catalog(db: Session) -> None:
    """Idempotently ensure every clothing category has curated visual reference designs."""
    existing = {
        (row.category, row.name)
        for row in db.query(DesignCatalogItem.category, DesignCatalogItem.name).all()
    }
    added = False
    for item in DESIGN_SPECS:
        if (item[0], item[1]) in existing:
            continue
        db.add(
            DesignCatalogItem(
                category=item[0],
                name=item[1],
                description=item[2],
                default_neck=item[3],
                default_sleeve=item[4],
                default_collar=item[5],
                default_back=item[6],
                default_front=item[7],
                default_length=item[8],
                default_fitting=item[9],
                base_stitching_cost=item[10],
                meters_required=item[11],
                svg_variant=item[12],
                is_sample=True,
            )
        )
        added = True
    if added:
        db.commit()


def ensure_seed_data(db: Session) -> None:
    """Populate initial demo users, shops, fabrics, design catalog, and sample orders if DB is empty."""
    _ensure_design_catalog(db)
    if db.query(User).count() > 0:
        return

    customer = User(
        name="Ananya Rao",
        email="ananya@stylestitch.demo",
        password_hash=hash_password("StyleStitch123!"),
        role="customer",
        phone="+91 98450 22190",
    )
    tailor_owner_1 = User(
        name="Meera Krishnan",
        email="atelier@stylestitch.demo",
        password_hash=hash_password("Tailor123!"),
        role="tailor",
        phone="+91 98401 44120",
    )
    tailor_owner_2 = User(
        name="Arjun Malhotra",
        email="savile@stylestitch.demo",
        password_hash=hash_password("Tailor123!"),
        role="tailor",
        phone="+91 98200 77812",
    )
    admin = User(
        name="StyleStitch Concierge Admin",
        email="admin@stylestitch.demo",
        password_hash=hash_password("Admin123!"),
        role="admin",
        phone="+91 80000 10000",
    )
    db.add_all([customer, tailor_owner_1, tailor_owner_2, admin])
    db.flush()

    db.add(
        MeasurementProfile(
            user_id=customer.id,
            label="Ananya — Festive Couture Fit",
            standard_size="M",
            shoulder=14.5,
            chest=36.0,
            waist=30.0,
            hip=38.5,
            sleeve_length=15.0,
            armhole=16.5,
            neck=14.0,
            dress_length=42.0,
            unit="in",
        )
    )
    db.add(
        DeliveryAddress(
            user_id=customer.id,
            label="Home — Indiranagar",
            recipient_name="Ananya Rao",
            phone="+91 98450 22190",
            street="42, 12th Main Road, HAL 2nd Stage",
            city="Bengaluru",
            state="Karnataka",
            postal_code="560038",
            is_default=True,
        )
    )

    shops = [
        TailorShop(
            owner_id=tailor_owner_1.id,
            name="Royal Loom Atelier",
            city="Bengaluru",
            specialty="Kanjivaram Silk, Zari Blouses & Bridal Couture",
            bio="Heritage handloom specialists crafting structured saree blouses, embroidered chudidhars, and heirloom silk ensembles.",
            rating=4.9,
            review_count=214,
            base_stitching_fee=950.0,
            lead_time_days=6,
            verified=True,
            is_sample=True,
        ),
        TailorShop(
            owner_id=tailor_owner_2.id,
            name="Savile & Drape Bespoke",
            city="Mumbai",
            specialty="Structured Jackets, Linen Shirts & Evening Gowns",
            bio="Contemporary pattern architects merging Savile Row precision with effortless drape in satin, velvet, and Belgian linen.",
            rating=4.8,
            review_count=168,
            base_stitching_fee=1200.0,
            lead_time_days=7,
            verified=True,
            is_sample=True,
        ),
        TailorShop(
            owner_id=tailor_owner_1.id,
            name="Zari & Chiffon Studio",
            city="Jaipur",
            specialty="Hand Embroidery, Mirror Work & Designer Kurtis",
            bio="Artisan embroidery guild specializing in fine Resham, Aari, mirror work, and delicate georgette & chiffon silhouettes.",
            rating=4.9,
            review_count=142,
            base_stitching_fee=880.0,
            lead_time_days=5,
            verified=True,
            is_sample=True,
        ),
        TailorShop(
            owner_id=tailor_owner_2.id,
            name="Maison Cotton & Loom",
            city="Chennai",
            specialty="Breathable Organic Cotton, Kurtis & Tailored Trousers",
            bio="Minimalist everyday tailoring studio dedicated to crisp organic cottons, Mulmul, and breathable resort linen.",
            rating=4.7,
            review_count=96,
            base_stitching_fee=720.0,
            lead_time_days=4,
            verified=True,
            is_sample=True,
        ),
    ]
    db.add_all(shops)
    db.flush()

    fabric_specs = [
        {
            "shop": shops[0],
            "name": "Kanjivaram Zari Brocade Silk",
            "category": "Silk",
            "description": "Lustrous pure mulberry silk woven with fine champagne-gold zari motifs, ideal for bridal saree blouses and festive chudidhars.",
            "price_per_meter": 1480.0,
            "weave_type": "Pure Mulberry Zari",
            "featured": True,
            "file": "kanjivaram_silk.svg",
            "bg": "#4A1120",
            "accent": "#E5C98B",
            "pattern": "zari",
            "colors": [
                ("Imperial Maroon", "#5C1224", 24.5),
                ("Champagne Gold", "#C9A45C", 18.0),
                ("Emerald Peacock", "#124E42", 14.0),
                ("Obsidian Onyx", "#16161B", 11.5),
            ],
        },
        {
            "shop": shops[3],
            "name": "Giza Organic Mercerized Cotton",
            "category": "Cotton",
            "description": "Silky-smooth long-staple Egyptian cotton with crisp breathability for tailored shirts, everyday kurtis, and summer blouses.",
            "price_per_meter": 540.0,
            "weave_type": "120s Two-Ply Cotton",
            "featured": True,
            "file": "giza_cotton.svg",
            "bg": "#EAE5DC",
            "accent": "#C9A45C",
            "pattern": "linen",
            "colors": [
                ("Alabaster Ivory", "#F4F0E8", 42.0),
                ("Midnight Ink", "#182032", 31.0),
                ("Sage Olive", "#5F6F5E", 22.0),
                ("Sandstone Beige", "#C9B99B", 19.5),
            ],
        },
        {
            "shop": shops[1],
            "name": "Duchess Couture Liquid Satin",
            "category": "Satin",
            "description": "Heavyweight double-faced silk-blend satin with luminous liquid fall, sculpted for long evening dresses and statement blouses.",
            "price_per_meter": 1120.0,
            "weave_type": "Double-Faced Duchess",
            "featured": True,
            "file": "duchess_satin.svg",
            "bg": "#1B1B22",
            "accent": "#D8B878",
            "pattern": "satin",
            "colors": [
                ("Champagne Pearl", "#E6D3AD", 26.0),
                ("Obsidian Noir", "#121216", 30.0),
                ("Rosewood Blush", "#B86E74", 16.5),
                ("Sapphire Dusk", "#1B3358", 12.0),
            ],
        },
        {
            "shop": shops[1],
            "name": "Belgian Flax Tailored Linen",
            "category": "Linen",
            "description": "Architectural pure European flax linen with subtle slub texture, engineered for sharp jackets, trousers, and resort shirts.",
            "price_per_meter": 890.0,
            "weave_type": "Pure Flax Slub",
            "featured": True,
            "file": "belgian_linen.svg",
            "bg": "#CBBFA8",
            "accent": "#3E382F",
            "pattern": "linen",
            "colors": [
                ("Oatmeal Flax", "#D7CBB5", 34.0),
                ("Charcoal Slate", "#2F3238", 25.0),
                ("Terracotta Clay", "#9D503C", 15.0),
                ("Ivory Chalk", "#F7F4EE", 28.0),
            ],
        },
        {
            "shop": shops[2],
            "name": "Bemberg Sheer Silk Georgette",
            "category": "Georgette",
            "description": "Feather-light crinkled silk georgette with effortless movement for flowing anarkalis, kurtis, and layered long dresses.",
            "price_per_meter": 760.0,
            "weave_type": "Crinkle Viscose Georgette",
            "featured": False,
            "file": "silk_georgette.svg",
            "bg": "#243B4A",
            "accent": "#E5C98B",
            "pattern": "drape",
            "colors": [
                ("Teal Mist", "#224E59", 29.0),
                ("Plum Velvet", "#4B2246", 17.5),
                ("Warm Ivory", "#F2ECE1", 22.0),
            ],
        },
        {
            "shop": shops[1],
            "name": "Micro-Silk Royal Velvet",
            "category": "Velvet",
            "description": "Plush high-density micro-silk velvet with deep light absorption, crafted for winter couture jackets and designer saree blouses.",
            "price_per_meter": 1350.0,
            "weave_type": "9000 Micro-Silk Pile",
            "featured": True,
            "file": "royal_velvet.svg",
            "bg": "#152D28",
            "accent": "#C9A45C",
            "pattern": "velvet",
            "colors": [
                ("Emerald Noir", "#10382F", 18.0),
                ("Burgundy Wine", "#4A121E", 20.0),
                ("Jet Black", "#0C0C0F", 24.0),
            ],
        },
        {
            "shop": shops[2],
            "name": "Pure Mulberry Silk Chiffon",
            "category": "Chiffon",
            "description": "Airy translucent chiffon with whisper-soft drape, suited for romantic flared sleeves, dupattas, and lined evening silhouettes.",
            "price_per_meter": 680.0,
            "weave_type": "Fine Twist Chiffon",
            "featured": False,
            "file": "mulberry_chiffon.svg",
            "bg": "#7B4F5B",
            "accent": "#F5E2BC",
            "pattern": "drape",
            "colors": [
                ("Dusty Mauve", "#8A5E6A", 21.0),
                ("Champagne Cream", "#EDE0C8", 27.0),
                ("Coral Dawn", "#D16A5A", 14.0),
            ],
        },
        {
            "shop": shops[0],
            "name": "Atelier Gold-Foil Organza Jacquard",
            "category": "Designer Fabrics",
            "description": "Runway-grade metallic jacquard organza interwoven with antique gold threads for architectural designer blouses and couture jackets.",
            "price_per_meter": 1950.0,
            "weave_type": "Bespoke Metallic Jacquard",
            "featured": True,
            "file": "designer_jacquard.svg",
            "bg": "#121217",
            "accent": "#E5C98B",
            "pattern": "zari",
            "colors": [
                ("Gilded Obsidian", "#16161B", 16.0),
                ("Antique Champagne", "#C9A45C", 13.5),
                ("Ivory Gold", "#EFE6D5", 11.0),
            ],
        },
        {
            "shop": shops[3],
            "name": "Chanderi Cotton-Silk Tissue",
            "category": "Designer Fabrics",
            "description": "Heritage Chanderi warp-silk and weft-cotton blend offering featherlight shimmer for designer kurtis and festive chudidhars.",
            "price_per_meter": 1190.0,
            "weave_type": "Handloom Chanderi",
            "featured": False,
            "file": "chanderi_tissue.svg",
            "bg": "#8C6D3F",
            "accent": "#F7E7C4",
            "pattern": "zari",
            "colors": [
                ("Gilded Sand", "#B89356", 19.0),
                ("Lotus Pink", "#C77487", 15.5),
                ("Ivory Mist", "#F6F1E7", 23.0),
            ],
        },
    ]

    created_fabrics: list[Fabric] = []
    for spec in fabric_specs:
        img_url = _write_fabric_svg(
            spec["file"],
            spec["name"],
            f"{spec['category']} · {spec['shop'].name}",
            spec["bg"],
            spec["accent"],
            spec["pattern"],
        )
        fab = Fabric(
            shop_id=spec["shop"].id,
            name=spec["name"],
            category=spec["category"],
            description=spec["description"],
            price_per_meter=spec["price_per_meter"],
            image_url=img_url,
            weave_type=spec["weave_type"],
            is_featured=spec["featured"],
            is_sample=True,
        )
        db.add(fab)
        db.flush()
        for cname, chex, stock in spec["colors"]:
            db.add(
                FabricColor(
                    fabric_id=fab.id,
                    color_name=cname,
                    hex_code=chex,
                    stock_meters=stock,
                )
            )
        created_fabrics.append(fab)

    db.flush()

    first_fabric = created_fabrics[0]
    first_color = db.query(FabricColor).filter(FabricColor.fabric_id == first_fabric.id).first()

    sample_order = Order(
        order_number="SS-2026-1042",
        customer_id=customer.id,
        shop_id=shops[0].id,
        fabric_id=first_fabric.id,
        fabric_color_id=first_color.id,
        status="Stitching in Progress",
        measurements_json={
            "standard_size": "M",
            "unit": "in",
            "shoulder": 14.5,
            "chest": 36.0,
            "waist": 30.0,
            "hip": 38.5,
            "sleeve_length": 15.0,
            "armhole": 16.5,
            "neck": 14.0,
            "dress_length": 14.5,
        },
        design_json={
            "category": "Designer Blouse",
            "design_name": "Corset-Inspired Illusion Bridal Blouse",
            "neck_design": "Boat Neck",
            "sleeve_design": "Elbow Length",
            "collar_style": "None",
            "back_design": "Keyhole Tie-Back",
            "front_design": "Princess Darted",
            "length": "Cropped (14.5 in)",
            "fitting": "Sculpted Couture",
            "cuts_and_patterns": "Princess Seam + Gold Piping",
        },
        embroidery_json={
            "embellishments": ["Zari Work", "Beads", "Hooks and Clips"],
            "placement": "Neckline, Sleeve Borders & Back Keyhole",
            "color": "Champagne Gold",
            "style": "Balanced",
        },
        custom_instructions="Please add soft cotton mulmul lining and antique gold tassels on the back dori.",
        fabric_cost=1850.0,
        stitching_cost=1792.5,
        customization_cost=1430.0,
        delivery_charge=0.0,
        total_price=5072.5,
        estimated_delivery_date=(date.today() + timedelta(days=4)).isoformat(),
        delivery_address_json={
            "label": "Home — Indiranagar",
            "recipient_name": "Ananya Rao",
            "phone": "+91 98450 22190",
            "street": "42, 12th Main Road, HAL 2nd Stage",
            "city": "Bengaluru",
            "state": "Karnataka",
            "postal_code": "560038",
        },
        payment_status="Paid",
        payment_method="UPI / Card (Demo Gateway)",
        payment_ref="PAY-SS-994012",
    )
    db.add(sample_order)
    db.flush()

    for stage, note in [
        ("Order Placed", "Customer confirmed custom Kanjivaram blouse design."),
        ("Order Accepted", "Master Tailor Meera Krishnan accepted the order."),
        ("Fabric Prepared", "Pure mulberry silk pre-shrunk and steam-pressed."),
        ("Cutting Started", "Princess-seam paper pattern drafted and cut."),
        ("Stitching in Progress", "Main bodice assembly and lining underway."),
    ]:
        db.add(
            OrderTimelineEvent(
                order_id=sample_order.id,
                stage=stage,
                note=note,
                updated_by="Royal Loom Atelier",
            )
        )

    db.add_all(
        [
            Review(
                user_id=customer.id,
                shop_id=shops[0].id,
                order_id=sample_order.id,
                rating=5,
                comment="The Kanjivaram blouse fit like a second skin—no alterations needed and the champagne zari border matched my saree flawlessly.",
            ),
            Review(
                user_id=customer.id,
                shop_id=shops[1].id,
                rating=5,
                comment="Savile & Drape nailed my Belgian linen blazer measurements. The shoulder line and internal piping feel genuinely couture.",
            ),
            Review(
                user_id=customer.id,
                shop_id=shops[2].id,
                rating=5,
                comment="Uploaded a rough sketch for my festive kurti and the hand embroidery came out even cleaner than the reference.",
            ),
        ]
    )
    db.commit()
