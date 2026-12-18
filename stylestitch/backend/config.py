"""Application configuration for StyleStitch."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = BASE_DIR / "uploads"
REFERENCE_UPLOAD_DIR = UPLOAD_DIR / "references"
GENERATED_UPLOAD_DIR = UPLOAD_DIR / "generated"
FABRIC_ASSET_DIR = BASE_DIR / "assets" / "fabrics"
FRONTEND_DIR = BASE_DIR / "frontend"

for _dir in (
    DATA_DIR,
    UPLOAD_DIR,
    REFERENCE_UPLOAD_DIR,
    GENERATED_UPLOAD_DIR,
    FABRIC_ASSET_DIR,
):
    _dir.mkdir(parents=True, exist_ok=True)

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{(DATA_DIR / 'stylestitch.db').as_posix()}",
)

SECRET_KEY = os.getenv("STYLESTITCH_SECRET_KEY", "stylestitch-dev-atelier-secret-change-in-prod")
TOKEN_TTL_SECONDS = int(os.getenv("STYLESTITCH_TOKEN_TTL", str(60 * 60 * 24 * 7)))
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_TEXT_MODEL = os.getenv("STYLESTITCH_GEMINI_TEXT_MODEL", "gemini-4-hydrogen")
GEMINI_IMAGE_MODEL = os.getenv("STYLESTITCH_GEMINI_IMAGE_MODEL", "gemini-nano-banana-3")
GEMINI_IMAGE_FALLBACK_MODEL = os.getenv(
    "STYLESTITCH_GEMINI_IMAGE_FALLBACK_MODEL", "gemini-nano-banana-2.1"
)
