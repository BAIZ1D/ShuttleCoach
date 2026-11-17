"""Video clip upload staging route for the v2 CV-01 analysis pipeline."""

import math
from uuid import uuid4

from fastapi import APIRouter, status

from src.api.schemas import (
    MAX_VIDEO_SIZE_BYTES,
    PipelineStage,
    VideoUploadSessionRequest,
    VideoUploadSessionResponse,
)

router = APIRouter(tags=["video"])

CV01_PIPELINE_ROADMAP: list[PipelineStage] = [
    PipelineStage(
        stage="1_shuttle_tracking",
        component="TrackNet",
        description="Frame-level shuttlecock trajectory extraction across rally clips.",
    ),
    PipelineStage(
        stage="2_player_pose",
        component="YOLOv8-pose",
        description="Player footwork and racket-arm keypoint detection on court.",
    ),
    PipelineStage(
        stage="3_homography_projection",
        component="4-Point Court Homography",
        description="Project pixel coordinates into [0, 5.18m] x [0, 13.4m] real-world court space.",
    ),
    PipelineStage(
        stage="4_tactical_inference",
        component="ShuttleCoach Tactical Engine",
        description="Generate stroke recommendations and win-probability deltas per rally state.",
    ),
]


@router.post(
    "/video/upload-session",
    response_model=VideoUploadSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def stage_video_upload_session(
    payload: VideoUploadSessionRequest,
) -> VideoUploadSessionResponse:
    """Validate clip metadata and stage a v2 preview upload session without persisting raw bytes."""
    chunk_count = math.ceil(payload.file_size_bytes / payload.chunk_size_bytes)
    return VideoUploadSessionResponse(
        session_id=str(uuid4()),
        status="staged_v2_preview",
        max_size_bytes=MAX_VIDEO_SIZE_BYTES,
        chunk_count=chunk_count,
        supported_codecs=["H.264/MP4"],
        pipeline_roadmap=CV01_PIPELINE_ROADMAP,
    )
