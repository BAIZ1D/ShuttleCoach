"""FastAPI application factory and health endpoint for ShuttleCoach SEA Tier-2 API."""

import math
import os
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from src.api.routes.model import load_onnx_manifest
from src.api.routes.model import router as model_router
from src.api.routes.telemetry import get_telemetry_buffer_count
from src.api.routes.telemetry import router as telemetry_router
from src.api.routes.video import router as video_router
from src.api.schemas import HealthResponse

DEFAULT_API_HOST = "127.0.0.1"
DEFAULT_API_PORT = 6251

DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:4173",
    "https://baiz1d.github.io",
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


def _sanitize_validation_value(value: Any) -> Any:
    """Convert non-finite floats in validation error payloads to strings for JSON compliance."""
    if isinstance(value, float) and not math.isfinite(value):
        return str(value)
    if isinstance(value, list):
        return [_sanitize_validation_value(item) for item in value]
    if isinstance(value, tuple):
        return [_sanitize_validation_value(item) for item in value]
    if isinstance(value, dict):
        return {k: _sanitize_validation_value(v) for k, v in value.items()}
    return value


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
        allow_methods=["GET", "POST", "PUT", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized = _sanitize_validation_value(list(exc.errors()))
        return JSONResponse(
            status_code=422,
            content={"detail": jsonable_encoder(sanitized)},
        )

    application.include_router(model_router, prefix="/api/v1")
    application.include_router(telemetry_router, prefix="/api/v1")
    application.include_router(video_router, prefix="/api/v1")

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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "src.api.main:app",
        host=os.getenv("SHUTTLECOACH_API_HOST", DEFAULT_API_HOST),
        port=int(os.getenv("SHUTTLECOACH_API_PORT", str(DEFAULT_API_PORT))),
        reload=True,
    )
