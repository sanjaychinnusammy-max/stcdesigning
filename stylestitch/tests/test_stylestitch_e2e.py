"""End-to-end API & workflow tests for StyleStitch."""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

# Use isolated test DB
TEST_DB = ROOT / "data" / "test_stylestitch.db"
if TEST_DB.exists():
    TEST_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"

from backend.database import engine  # noqa: E402
from backend.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_frontend_serving(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["service"] == "StyleStitch"

    home = client.get("/")
    assert home.status_code == 200
    assert "StyleStitch" in home.text

    asset = client.get("/assets/fabrics/kanjivaram_silk.svg")
    assert asset.status_code == 200
    assert "<svg" in asset.text


def test_marketplace_categories_fabrics_shops_designs(client: TestClient):
    cats = client.get("/api/categories").json()
    assert len(cats["fabric_categories"]) == 8
    assert len(cats["clothing_categories"]) == 10
    assert len(cats["embellishment_options"]) == 10
    assert len(cats["order_stages"]) == 9

    fabrics = client.get("/api/fabrics").json()["fabrics"]
    assert len(fabrics) >= 8
    assert all(f["is_sample"] is True for f in fabrics)
    assert all(len(f["colors"]) >= 1 for f in fabrics)

    shops = client.get("/api/shops").json()["shops"]
    assert len(shops) >= 4

    designs = client.get("/api/designs").json()["designs"]
    assert len(designs) >= 20
    for cat in cats["clothing_categories"]:
        assert sum(1 for d in designs if d["category"] == cat) >= 2


def test_ai_status_and_clean_unconfigured_handling(client: TestClient):
    status_res = client.get("/api/ai/status").json()
    assert status_res["sdk_available"] is True
    assert "text_model" in status_res

    ai_res = client.post(
        "/api/ai/design-generate",
        json={
            "fabric_name": "Kanjivaram Zari Brocade Silk",
            "fabric_category": "Silk",
            "color_name": "Imperial Maroon",
            "color_hex": "#5C1224",
            "clothing_category": "Designer Blouse",
            "design_name": "Corset-Inspired Illusion Bridal Blouse",
            "neck_design": "Boat Neck",
            "sleeve_design": "Elbow Length",
            "back_design": "Keyhole Tie-Back",
            "front_design": "Princess Darted",
            "length": "Cropped (14.5 in)",
            "fitting": "Sculpted Couture",
            "embellishments": ["Zari Work", "Beads"],
        },
    )
    assert ai_res.status_code == 200
    body = ai_res.json()
    # Must never pretend AI generation succeeded if GEMINI_API_KEY is missing
    if not status_res["configured"]:
        assert body["status"] == "api_key_missing"
        assert body["generated_image_url"] is None


def test_full_six_step_customer_tailor_admin_workflow(client: TestClient):
    # 1. Register new Customer
    reg_cust = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Nair",
            "email": "priya.test@stylestitch.demo",
            "password": "Password123!",
            "role": "customer",
            "phone": "+91 99001 12233",
        },
    )
    assert reg_cust.status_code == 201
    cust_token = reg_cust.json()["access_token"]

    # 2. Save custom measurements & delivery address
    meas_res = client.post(
        "/api/customer/measurements",
        headers=_auth_header(cust_token),
        json={
            "label": "Priya Couture Fit",
            "standard_size": "M",
            "shoulder": 14.5,
            "chest": 36.0,
            "waist": 30.0,
            "hip": 38.0,
            "sleeve_length": 15.0,
            "armhole": 16.5,
            "neck": 14.0,
            "dress_length": 14.5,
            "unit": "in",
        },
    )
    assert meas_res.status_code == 201

    addr_res = client.post(
        "/api/customer/addresses",
        headers=_auth_header(cust_token),
        json={
            "label": "Home",
            "recipient_name": "Priya Nair",
            "phone": "+91 99001 12233",
            "street": "101 MG Road",
            "city": "Bengaluru",
            "state": "Karnataka",
            "postal_code": "560001",
            "is_default": True,
        },
    )
    assert addr_res.status_code == 201

    # 3. Upload a reference image (1x1 PNG)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc``\xf8\x0f\x00"
        b"\x01\x01\x01\x00\x18\xdd\x8d\xb0\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    up_res = client.post(
        "/api/uploads/reference",
        files={"file": ("sketch.png", io.BytesIO(png_bytes), "image/png")},
    )
    assert up_res.status_code == 200
    ref_url = up_res.json()["url"]

    # 4. Register new Tailor Shop and publish a LIVE (is_sample=False) fabric
    reg_tailor = client.post(
        "/api/auth/register",
        json={
            "name": "Kabir Studio",
            "email": "kabir.tailor@stylestitch.demo",
            "password": "Password123!",
            "role": "tailor",
            "phone": "+91 98111 22334",
            "shop_name": "Kabir Bespoke House",
            "shop_city": "Delhi",
            "shop_specialty": "Bridal Silk & Zari",
        },
    )
    assert reg_tailor.status_code == 201
    tailor_token = reg_tailor.json()["access_token"]

    pub_fab = client.post(
        "/api/tailor/fabrics",
        headers=_auth_header(tailor_token),
        json={
            "name": "Banarasi Tissue Brocade",
            "category": "Silk",
            "description": "Handwoven Banarasi pure tissue silk with antique gold zari.",
            "price_per_meter": 1600.0,
            "weave_type": "Handloom Banarasi",
            "colors": [
                {"color_name": "Crimson Gold", "hex_code": "#7A1228", "stock_meters": 12.0},
            ],
        },
    )
    assert pub_fab.status_code == 201
    live_fabric = pub_fab.json()["fabric"]
    assert live_fabric["is_sample"] is False
    live_color = live_fabric["colors"][0]

    # 5. Customer quotes & places order for the live fabric
    quote_res = client.post(
        "/api/orders/estimate",
        json={
            "fabric_id": live_fabric["id"],
            "category": "Designer Blouse",
            "embellishments": ["Zari Work", "Mirror Work"],
            "intensity": "Balanced",
        },
    )
    assert quote_res.status_code == 200
    quote = quote_res.json()["quote"]
    assert quote["total_price"] > 0

    order_res = client.post(
        "/api/orders",
        headers=_auth_header(cust_token),
        json={
            "fabric_id": live_fabric["id"],
            "fabric_color_id": live_color["id"],
            "measurements": meas_res.json()["measurement"],
            "design": {
                "category": "Designer Blouse",
                "design_name": "Corset-Inspired Illusion Bridal Blouse",
                "neck_design": "Boat Neck",
                "sleeve_design": "Elbow Length",
                "back_design": "Keyhole Tie-Back",
                "front_design": "Princess Darted",
                "length": "Cropped (14.5 in)",
                "fitting": "Sculpted Couture",
            },
            "embroidery": {
                "embellishments": ["Zari Work", "Mirror Work"],
                "placement": "Neckline & Sleeves",
                "color": "Champagne Gold",
                "style": "Balanced",
            },
            "custom_instructions": "Add soft cotton lining",
            "reference_image_url": ref_url,
            "delivery_address": addr_res.json()["address"],
        },
    )
    assert order_res.status_code == 201
    order = order_res.json()["order"]
    assert order["status"] == "Order Placed"

    # Stock should be deducted from 12.0m
    refreshed_fab = client.get(f"/api/fabrics/{live_fabric['id']}").json()["fabric"]
    assert refreshed_fab["colors"][0]["stock_meters"] < 12.0

    # Tailor can add a new colour swatch & adjust stock
    add_col_res = client.post(
        f"/api/tailor/fabrics/{live_fabric['id']}/colors",
        headers=_auth_header(tailor_token),
        json={"color_name": "Royal Emerald", "hex_code": "#114B3F", "stock_meters": 0.0},
    )
    assert add_col_res.status_code == 201
    added_colors = add_col_res.json()["fabric"]["colors"]
    zero_stock_color = [c for c in added_colors if c["color_name"] == "Royal Emerald"][0]
    assert zero_stock_color["stock_meters"] == 0.0

    # Ordering an out-of-stock colour is rejected cleanly
    oos_order = client.post(
        "/api/orders",
        headers=_auth_header(cust_token),
        json={
            "fabric_id": live_fabric["id"],
            "fabric_color_id": zero_stock_color["id"],
            "measurements": meas_res.json()["measurement"],
            "design": {"category": "Designer Blouse", "design_name": "Test"},
            "embroidery": {"embellishments": [], "style": "Balanced"},
            "delivery_address": addr_res.json()["address"],
        },
    )
    assert oos_order.status_code == 400

    # 6. Tailor accepts order and updates stages through to Delivered
    dec_res = client.post(
        f"/api/tailor/orders/{order['id']}/decision",
        headers=_auth_header(tailor_token),
        json={"decision": "accept", "note": "Accepted by Kabir Bespoke House"},
    )
    assert dec_res.status_code == 200
    assert dec_res.json()["order"]["status"] == "Order Accepted"

    for next_stage in ["Fabric Prepared", "Stitching in Progress", "Delivered"]:
        st_res = client.patch(
            f"/api/tailor/orders/{order['id']}/status",
            headers=_auth_header(tailor_token),
            json={"status": next_stage, "note": f"Stage {next_stage}"},
        )
        assert st_res.status_code == 200
        assert st_res.json()["order"]["status"] == next_stage

    # Customer sees full timeline
    cust_order = client.get(f"/api/orders/{order['id']}", headers=_auth_header(cust_token)).json()["order"]
    assert cust_order["status"] == "Delivered"
    assert len(cust_order["timeline"]) == 5

    # 7. Admin login & analytics check
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@stylestitch.demo", "password": "Admin123!"},
    ).json()
    ov = client.get("/api/admin/overview", headers=_auth_header(admin_login["access_token"])).json()
    assert ov["metrics"]["live_fabrics"] >= 1
    assert ov["metrics"]["total_orders"] >= 2


def test_gemini_ai_service_with_mocked_client(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    import base64
    import json
    from types import SimpleNamespace
    import google.genai as genai
    from backend import ai_service

    sample_blueprint = {
        "design_title": "Maharani Zari Couture Blouse",
        "tailor_blueprint": "Draft princess-seam bodice with 0.5in ease and cotton mulmul lining.",
        "silhouette_notes": "Boat neck elongates collarbone while elbow sleeves balance zari cuffs.",
        "embroidery_placement_plan": "Antique gold zari along neckline and 2in sleeve hem.",
        "fabric_compatibility_note": "Pre-shrink pure silk; finish seams with French binding.",
        "reference_image_analysis": "No reference photo supplied.",
        "image_generation_prompt": "Imperial maroon Kanjivaram silk boat-neck blouse with gold zari.",
        "alternative_suggestions": [
            {
                "title": "Regal Sweetheart Variation",
                "rationale": "Softens neckline for statement necklaces.",
                "neck_design": "Sweetheart",
                "sleeve_design": "Puffed Heritage",
                "back_design": "Deep U-Back with Dori",
                "embroidery_note": "Add kundan motifs on sleeve puff.",
            },
            {
                "title": "Minimalist Piping Edit",
                "rationale": "Keeps focus on brocade weave.",
                "neck_design": "Boat Neck",
                "sleeve_design": "Three-Quarter Fitted",
                "back_design": "Keyhole Tie-Back",
                "embroidery_note": "Fine gold piping only.",
            },
            {
                "title": "Bridal Sheer Back",
                "rationale": "Adds contemporary couture drama.",
                "neck_design": "Square Neckline",
                "sleeve_design": "Elbow Length",
                "back_design": "Sheer Buttoned Back",
                "embroidery_note": "Pearl buttons with gold loops.",
            },
        ],
    }

    fake_png = base64.b64encode(b"\x89PNG\r\n\x1a\nfake").decode("ascii")

    class FakeInteractions:
        def create(self, **kwargs):
            if kwargs.get("model") == ai_service.GEMINI_TEXT_MODEL:
                return SimpleNamespace(output_text=json.dumps(sample_blueprint))
            return SimpleNamespace(output_image=SimpleNamespace(data=fake_png))

    class FakeClient:
        def __init__(self, **kwargs):
            self.interactions = FakeInteractions()

    monkeypatch.setattr(ai_service, "GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(genai, "Client", FakeClient)

    res = client.post(
        "/api/ai/design-generate",
        json={
            "fabric_name": "Kanjivaram Zari Brocade Silk",
            "fabric_category": "Silk",
            "color_name": "Imperial Maroon",
            "color_hex": "#5C1224",
            "clothing_category": "Designer Blouse",
            "design_name": "Corset-Inspired Illusion Bridal Blouse",
            "neck_design": "Boat Neck",
            "sleeve_design": "Elbow Length",
            "back_design": "Keyhole Tie-Back",
            "front_design": "Princess Darted",
            "length": "Cropped (14.5 in)",
            "fitting": "Sculpted Couture",
            "embellishments": ["Zari Work"],
            "generate_image": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["blueprint"]["design_title"] == "Maharani Zari Couture Blouse"
    assert len(data["blueprint"]["alternative_suggestions"]) == 3
    assert data["generated_image_url"].startswith("/uploads/generated/ai_preview_")
    generated_file = ROOT / data["generated_image_url"].lstrip("/")
    assert generated_file.exists()
    generated_file.unlink()
