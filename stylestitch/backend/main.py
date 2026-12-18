"""FastAPI application entry point for StyleStitch."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import FABRIC_ASSET_DIR, FRONTEND_DIR, UPLOAD_DIR
from .database import Base, SessionLocal, engine
from .routers import (
    admin_router,
    ai_router,
    auth_router,
    customer_router,
    marketplace_router,
    orders_router,
    tailor_router,
)
from .seed import ensure_seed_data


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_seed_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="StyleStitch API",
    description="AI-Powered Custom Clothing Design & Tailoring Delivery Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(marketplace_router.router)
app.include_router(customer_router.router)
app.include_router(orders_router.router)
app.include_router(tailor_router.router)
app.include_router(admin_router.router)
app.include_router(ai_router.router)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.mount("/assets/fabrics", StaticFiles(directory=str(FABRIC_ASSET_DIR)), name="fabric-assets")
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="frontend-static")


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "service": "StyleStitch"}


@app.get("/")
def serve_index() -> FileResponse:
    index_path = FRONTEND_DIR / "index.html"
    return FileResponse(index_path)
