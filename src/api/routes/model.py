"""Dynamic ONNX model registry routes synchronized with models/onnx/manifest.json."""

import json
import os
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import ValidationError

from src.api.schemas import ModelRegistryResponse

MANIFEST_PATH = Path(__file__).resolve().parents[3] / "models" / "onnx" / "manifest.json"

router = APIRouter(tags=["model"])


def _resolve_manifest_path(path: Optional[Path] = None) -> Path:
    """Resolve manifest path, honoring SHUTTLECOACH_MANIFEST_PATH override if set."""
    if path is not None:
        return path
    env_override = os.getenv("SHUTTLECOACH_MANIFEST_PATH")
    if env_override:
        return Path(env_override)
    return MANIFEST_PATH


def load_onnx_manifest(path: Optional[Path] = None) -> ModelRegistryResponse:
    """Read and validate models/onnx/manifest.json dynamically on each request."""
    target = _resolve_manifest_path(path)
    try:
        raw = target.read_text(encoding="utf-8")
        payload = json.loads(raw)
        return ModelRegistryResponse.model_validate(payload)
    except (OSError, json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ONNX model manifest unavailable",
        ) from exc


@router.get("/model/latest", response_model=ModelRegistryResponse)
def get_latest_model_manifest() -> ModelRegistryResponse:
    """Return latest ONNX model metadata, byte sizes, and SHA-256 checksums."""
    return load_onnx_manifest()
