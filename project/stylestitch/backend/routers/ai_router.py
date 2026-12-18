"""Gemini AI Design Studio and secure image upload endpoints."""

from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel

from ..ai_service import (
    generate_design_intelligence,
    generate_garment_preview_image,
    get_ai_status,
)
from ..config import REFERENCE_UPLOAD_DIR
from ..schemas import AIDesignRequest

router = APIRouter(prefix="/api", tags=["ai-and-uploads"])

ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
MAX_UPLOAD_BYTES = 8 * 1024 * 1024


class ImagePreviewRequest(BaseModel):
    prompt: str
    reference_image_url: str | None = None


@router.get("/ai/status")
def ai_status() -> dict:
    return get_ai_status()


@router.post("/ai/design-generate")
def ai_design_generate(payload: AIDesignRequest) -> dict:
    return generate_design_intelligence(payload.model_dump())


@router.post("/ai/design-preview-image")
def ai_design_preview_image(payload: ImagePreviewRequest) -> dict:
    return generate_garment_preview_image(
        prompt=payload.prompt,
        reference_image_url=payload.reference_image_url,
    )


@router.post("/uploads/reference")
async def upload_reference_image(file: UploadFile = File(...)) -> dict:
    ext = Path(file.filename or "ref.png").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Upload PNG, JPG, JPEG, or WEBP.",
        )

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 8 MB limit.")

    filename = f"ref_{uuid.uuid4().hex[:12]}{ext}"
    target = REFERENCE_UPLOAD_DIR / filename
    target.write_bytes(content)

    return {
        "url": f"/uploads/references/{filename}",
        "filename": filename,
        "size_bytes": len(content),
    }
