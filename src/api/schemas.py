"""Pydantic v2 contracts for the ShuttleCoach SEA Tier-2 FastAPI microservice."""

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_VIDEO_SIZE_BYTES = 52_428_800  # 50 MB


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


class VideoUploadSessionRequest(BaseModel):
    """Staging metadata contract for v2 badminton rally video clip uploads."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    filename: str = Field(..., min_length=1, max_length=128)
    content_type: Literal["video/mp4", "video/quicktime"]
    file_size_bytes: int = Field(..., gt=0, le=MAX_VIDEO_SIZE_BYTES)
    chunk_size_bytes: int = Field(default=1_048_576, ge=65_536, le=10_485_760)
    court_calibration_points: Optional[list[tuple[float, float]]] = Field(
        default=None, min_length=4, max_length=4
    )
    camera_angle: Literal["court_level", "high_angle"] = "court_level"

    @field_validator("filename")
    @classmethod
    def validate_safe_video_filename(cls, value: str) -> str:
        """Reject path traversal characters and require an MP4 or MOV extension."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("filename must not be blank")
        if "/" in cleaned or "\\" in cleaned or ".." in cleaned:
            raise ValueError("filename must not contain path separators or traversal sequences")
        lowered = cleaned.lower()
        if not (lowered.endswith(".mp4") or lowered.endswith(".mov")):
            raise ValueError("filename must end with .mp4 or .mov")
        return cleaned


class PipelineStage(BaseModel):
    """Single stage in the v2 CV-01 video analysis pipeline roadmap."""

    stage: str
    component: str
    description: str


class VideoUploadSessionResponse(BaseModel):
    """Response payload for staged v2 video upload handshake."""

    session_id: str
    status: Literal["staged_v2_preview"]
    max_size_bytes: int
    chunk_count: int = Field(..., ge=1)
    supported_codecs: list[str]
    pipeline_roadmap: list[PipelineStage]


class VideoTimelineEvent(BaseModel):
    """Single rally shot event extracted from video clip analysis (TacticalQuery-compatible)."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    event_id: int = Field(..., ge=1)
    timestamp_s: float = Field(..., ge=0.0)
    ball_round: int = Field(..., ge=1, le=200)
    incoming_core_type_code: int = Field(..., ge=0, le=10)
    player_x_m: float = Field(..., ge=0.0, le=5.18)
    player_y_m: float = Field(..., ge=6.7, le=13.4)
    opponent_x_m: float = Field(..., ge=0.0, le=5.18)
    opponent_y_m: float = Field(..., ge=0.0, le=6.7)
    incoming_landing_x_m: float = Field(..., ge=0.0, le=5.18)
    incoming_landing_y_m: float = Field(..., ge=6.7, le=13.4)
    incoming_landing_zone: int = Field(..., ge=1, le=9)
    confidence: float = Field(..., ge=0.0, le=1.0)


class VideoChunkUploadResponse(BaseModel):
    """Acknowledgement for a single streamed video chunk written to staging disk."""

    session_id: str
    chunk_idx: int = Field(..., ge=0)
    received_bytes: int = Field(..., ge=1)
    total_received_bytes: int = Field(..., ge=1, le=MAX_VIDEO_SIZE_BYTES)
    received_chunks: int = Field(..., ge=1)
    total_chunks: int = Field(..., ge=1)


class VideoFinalizeResponse(BaseModel):
    """Acknowledgement that chunks were assembled on disk and CV job was queued."""

    session_id: str
    status: Literal["processing"]
    total_bytes: int = Field(..., ge=1, le=MAX_VIDEO_SIZE_BYTES)
    total_chunks: int = Field(..., ge=1)


class VideoSessionStatusResponse(BaseModel):
    """Polling response for video upload and server-side CV extraction status."""

    session_id: str
    status: Literal["staged", "uploading", "processing", "completed", "failed"]
    progress_pct: int = Field(..., ge=0, le=100)
    received_chunks: int = Field(..., ge=0)
    total_chunks: int = Field(..., ge=1)
    events: list[VideoTimelineEvent] = Field(default_factory=list)
    error: Optional[str] = None
