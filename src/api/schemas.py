"""Pydantic v2 contracts for the ShuttleCoach SEA Tier-2 FastAPI microservice."""

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class ModelArtifactMeta(BaseModel):
    """Metadata and integrity checksum for a single exported model or config artifact."""

    filename: str
    size_bytes: int = Field(..., ge=0)
    sha256: str


class ModelRegistryResponse(BaseModel):
    """Model registry payload synchronized with models/onnx/manifest.json."""

    model_version: str
    created_at_utc: str
    quantized: bool
    total_onnx_bytes: int = Field(..., ge=0)
    total_onnx_mb: float = Field(..., ge=0.0)
    size_budget_mb: float = Field(..., gt=0.0)
    models: dict[str, ModelArtifactMeta]
    policy_config: ModelArtifactMeta


class HealthResponse(BaseModel):
    """Service health check payload reflecting dynamic ONNX manifest availability."""

    status: Literal["ok", "degraded"]
    service: str
    model_version: Optional[str] = None
    manifest_available: bool
    telemetry_buffered: int = Field(..., ge=0)


class TelemetryEvent(BaseModel):
    """Strictly anonymous rally scenario event with zero PII fields."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    persona: Literal["INA", "MAS", "THA", "Neutral"]
    incoming_stroke_code: int = Field(..., ge=0, le=10)
    recommended_stroke_code: int = Field(..., ge=0, le=9)
    ball_round: int = Field(..., ge=1, le=200)
    inference_ms: Optional[float] = Field(default=None, ge=0.0, le=10000.0)
    offline_mode: bool = False


class TelemetryBatchRequest(BaseModel):
    """Bounded batch of anonymized rally scenario events (1 to 50 events)."""

    model_config = ConfigDict(extra="forbid")

    events: list[TelemetryEvent] = Field(..., min_length=1, max_length=50)


class TelemetryBatchResponse(BaseModel):
    """Acknowledgement for accepted anonymous telemetry batch."""

    status: Literal["accepted"]
    accepted_count: int = Field(..., ge=1, le=50)
    buffer_size: int = Field(..., ge=0)
