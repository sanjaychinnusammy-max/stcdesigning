"""Google Gemini API integration service using the official google-genai SDK."""

from __future__ import annotations

import base64
import mimetypes
import uuid
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field

from .config import (
    GEMINI_API_KEY,
    GEMINI_IMAGE_FALLBACK_MODEL,
    GEMINI_IMAGE_MODEL,
    GEMINI_TEXT_MODEL,
    GENERATED_UPLOAD_DIR,
    REFERENCE_UPLOAD_DIR,
)


class AlternativeSuggestion(BaseModel):
    title: str = Field(description="Short title for the alternative design variation.")
    rationale: str = Field(description="Why this variation suits the fabric, colour, and garment.")
    neck_design: str = Field(description="Recommended neck design.")
    sleeve_design: str = Field(description="Recommended sleeve design.")
    back_design: str = Field(description="Recommended back design.")
    embroidery_note: str = Field(description="Recommended embroidery placement and finish.")


class DesignBriefOutput(BaseModel):
    design_title: str = Field(description="Editorial couture name for this custom garment.")
    tailor_blueprint: str = Field(
        description="Actionable pattern-making and tailoring construction specification."
    )
    silhouette_notes: str = Field(
        description="How the selected neck, sleeve, back, front, and fitting combine visually."
    )
    embroidery_placement_plan: str = Field(
        description="Detailed placement map for zari, embroidery, borders, beads, or closures."
    )
    fabric_compatibility_note: str = Field(
        description="Drape, lining, seam allowance, and care guidance for the selected fabric and colour."
    )
    reference_image_analysis: str = Field(
        description="Observations extracted from the uploaded reference photo, or 'No reference photo supplied'."
    )
    image_generation_prompt: str = Field(
        description="Rich photorealistic fashion-studio prompt combining every garment detail."
    )
    alternative_suggestions: list[AlternativeSuggestion] = Field(
        description="Exactly 3 distinct alternative styling suggestions tailored to this fabric."
    )


def get_ai_status() -> dict[str, Any]:
    """Report real Gemini API readiness without masking missing credentials."""
    sdk_available = False
    try:
        from google import genai  # noqa: F401

        sdk_available = True
    except ImportError:
        sdk_available = False

    configured = bool(GEMINI_API_KEY) and sdk_available
    return {
        "configured": configured,
        "sdk_available": sdk_available,
        "api_key_present": bool(GEMINI_API_KEY),
        "text_model": GEMINI_TEXT_MODEL,
        "image_model": GEMINI_IMAGE_MODEL,
        "image_fallback_model": GEMINI_IMAGE_FALLBACK_MODEL,
        "message": (
            "Gemini API ready (gemini-4-hydrogen + gemini-nano-banana-3)."
            if configured
            else "GEMINI_API_KEY is not configured in environment. Set GEMINI_API_KEY to enable live Gemini AI design intelligence and Nano Banana 3 image generation."
        ),
    }


def _load_reference_image_block(reference_image_url: str | None) -> dict[str, Any] | None:
    """Resolve an uploaded reference image under /uploads/references/ to a Gemini inline image block."""
    if not reference_image_url:
        return None
    filename = Path(reference_image_url).name
    candidate = REFERENCE_UPLOAD_DIR / filename
    if not candidate.is_file():
        return None
    mime_type, _ = mimetypes.guess_type(candidate.name)
    if not mime_type or not mime_type.startswith("image/"):
        mime_type = "image/png"
    data_b64 = base64.b64encode(candidate.read_bytes()).decode("utf-8")
    return {"type": "image", "data": data_b64, "mime_type": mime_type}


def _build_design_prompt(payload: dict[str, Any]) -> str:
    emb_list = ", ".join(payload.get("embellishments") or []) or "Clean minimal finish (no heavy embellishment)"
    return (
        "You are StyleStitch's Senior Couture Pattern Architect and Fashion AI Stylist.\n"
        "Analyze the customer's exact custom garment specification below (and any attached reference photo) "
        "and produce a precise, tailor-ready blueprint plus 3 tasteful alternative styling variations.\n\n"
        f"Fabric: {payload['fabric_name']} ({payload['fabric_category']})\n"
        f"Colour: {payload['color_name']} ({payload['color_hex']})\n"
        f"Garment Category: {payload['clothing_category']} — Base Design: {payload['design_name']}\n"
        f"Neck Design: {payload['neck_design']}\n"
        f"Sleeve Design: {payload['sleeve_design']}\n"
        f"Collar Style: {payload.get('collar_style', 'None')}\n"
        f"Back Design: {payload['back_design']}\n"
        f"Front Design: {payload['front_design']}\n"
        f"Length: {payload['length']} | Fitting: {payload['fitting']} | Cuts & Patterns: {payload.get('cuts_and_patterns', 'Tailored Classic')}\n"
        f"Embellishments: {emb_list}\n"
        f"Embroidery Placement: {payload.get('embroidery_placement', 'Neckline & Sleeves')} | "
        f"Thread/Accent Colour: {payload.get('embroidery_color', 'Champagne Gold')} | "
        f"Style Intensity: {payload.get('embroidery_style', 'Balanced')}\n"
        f"Customer Additional Instructions: {payload.get('custom_instructions') or 'None'}\n"
    )


def generate_design_intelligence(payload: dict[str, Any]) -> dict[str, Any]:
    """Call Gemini 4 Hydrogen (Interactions API) for structured blueprint & suggestions, and optionally Nano Banana 3 for preview image."""
    status = get_ai_status()
    if not status["configured"]:
        return {
            "status": "api_key_missing",
            "configured": False,
            "error": status["message"],
            "blueprint": None,
            "generated_image_url": None,
        }

    from google import genai

    client = genai.Client(api_key=GEMINI_API_KEY)
    prompt_text = _build_design_prompt(payload)
    image_block = _load_reference_image_block(payload.get("reference_image_url"))

    input_payload: Any
    if image_block:
        input_payload = [
            {"type": "text", "text": prompt_text},
            image_block,
        ]
    else:
        input_payload = prompt_text

    try:
        interaction = client.interactions.create(
            model=GEMINI_TEXT_MODEL,
            input=input_payload,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": DesignBriefOutput.model_json_schema(),
            },
        )
        blueprint = DesignBriefOutput.model_validate_json(interaction.output_text).model_dump()
    except Exception as exc:
        return {
            "status": "error",
            "configured": True,
            "error": f"Gemini text design generation failed: {exc}",
            "blueprint": None,
            "generated_image_url": None,
        }

    generated_image_url: str | None = None
    image_error: str | None = None
    if payload.get("generate_image"):
        img_result = generate_garment_preview_image(
            prompt=blueprint["image_generation_prompt"],
            reference_image_url=payload.get("reference_image_url"),
        )
        if img_result.get("status") == "ok":
            generated_image_url = img_result["image_url"]
        else:
            image_error = img_result.get("error")

    return {
        "status": "ok",
        "configured": True,
        "model_used": GEMINI_TEXT_MODEL,
        "image_model_used": GEMINI_IMAGE_MODEL if generated_image_url else None,
        "blueprint": blueprint,
        "generated_image_url": generated_image_url,
        "image_error": image_error,
    }


def generate_garment_preview_image(
    *,
    prompt: str,
    reference_image_url: str | None = None,
) -> dict[str, Any]:
    """Generate a bespoke visual garment preview using Gemini Nano Banana 3 (or 2.1 fallback)."""
    status = get_ai_status()
    if not status["configured"]:
        return {
            "status": "api_key_missing",
            "configured": False,
            "error": status["message"],
            "image_url": None,
        }

    from google import genai

    client = genai.Client(api_key=GEMINI_API_KEY, http_options={"timeout": 300_000})
    studio_prompt = (
        "Luxury editorial atelier studio photography of a bespoke tailored garment on an invisible tailoring mannequin, "
        "clean ivory minimalist studio backdrop, crisp fabric texture, champagne-gold lighting accents. "
        f"{prompt}"
    )

    image_block = _load_reference_image_block(reference_image_url)
    input_payload: Any = (
        [{"type": "text", "text": studio_prompt}, image_block] if image_block else studio_prompt
    )

    last_error = None
    for model_name in (GEMINI_IMAGE_MODEL, GEMINI_IMAGE_FALLBACK_MODEL):
        try:
            interaction = client.interactions.create(
                model=model_name,
                input=input_payload,
                response_modalities=["text", "image"],
                response_format={
                    "type": "image",
                    "aspect_ratio": "3:4",
                    "image_size": "1K",
                },
            )
            if interaction.output_image and interaction.output_image.data:
                filename = f"ai_preview_{uuid.uuid4().hex[:12]}.png"
                out_path = GENERATED_UPLOAD_DIR / filename
                out_path.write_bytes(base64.b64decode(interaction.output_image.data))
                return {
                    "status": "ok",
                    "configured": True,
                    "model_used": model_name,
                    "image_url": f"/uploads/generated/{filename}",
                }
            last_error = f"{model_name} returned no image data."
        except Exception as exc:
            last_error = f"{model_name}: {exc}"

    return {
        "status": "error",
        "configured": True,
        "error": last_error or "Image generation failed.",
        "image_url": None,
    }
