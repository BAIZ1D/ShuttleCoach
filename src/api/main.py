"""FastAPI application factory and health endpoint for ShuttleCoach SEA Tier-2 API."""

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from src.api.routes.model import load_onnx_manifest
from src.api.routes.model import router as model_router
from src.api.routes.telemetry import get_telemetry_buffer_count
from src.api.routes.telemetry import router as telemetry_router
from src.api.schemas import HealthResponse

DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:4173",
]


def get_allowed_origins() -> list[str]:
    """Build explicit CORS origin allowlist, rejecting wildcard entries."""
    origins = list(DEFAULT_ALLOWED_ORIGINS)
    extra_raw = os.getenv("ALLOWED_ORIGINS", "")
    for item in extra_raw.split(","):
        origin = item.strip()
        if not origin or origin == "*":
            continue
        if origin not in origins:
            origins.append(origin)
    return origins


def create_app() -> FastAPI:
    """Create and configure the ShuttleCoach SEA Tier-2 FastAPI application."""
    application = FastAPI(
        title="ShuttleCoach SEA Tier-2 API",
        version="1.0.0",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=get_allowed_origins(),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    application.include_router(model_router, prefix="/api/v1")
    application.include_router(telemetry_router, prefix="/api/v1")

    @application.get("/api/v1/health", response_model=HealthResponse, tags=["health"])
    def health_check() -> HealthResponse:
        """Report service health, dynamic manifest status, and buffered telemetry count."""
        try:
            manifest = load_onnx_manifest()
            return HealthResponse(
                status="ok",
                service="shuttlecoach-sea-tier2",
                model_version=manifest.model_version,
                manifest_available=True,
                telemetry_buffered=get_telemetry_buffer_count(),
            )
        except HTTPException:
            return HealthResponse(
                status="degraded",
                service="shuttlecoach-sea-tier2",
                model_version=None,
                manifest_available=False,
                telemetry_buffered=get_telemetry_buffer_count(),
            )

    return application


app = create_app()
