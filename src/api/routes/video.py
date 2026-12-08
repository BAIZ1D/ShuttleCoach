"""Video clip upload, disk-chunked staging, and CV status routes for CV-01/CV-02."""

from __future__ import annotations

import math
import shutil
import tempfile
import threading
import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, status

from src.api.cv_worker import process_video_session
from src.api.schemas import (
    MAX_VIDEO_SIZE_BYTES,
    PipelineStage,
    VideoChunkUploadResponse,
    VideoFinalizeResponse,
    VideoSessionStatusResponse,
    VideoUploadSessionRequest,
    VideoUploadSessionResponse,
)

router = APIRouter(tags=["video"])

MAX_VIDEO_SESSIONS = 64
_COPY_BUFFER_BYTES = 65_536

VIDEO_SESSIONS: dict[str, dict[str, Any]] = {}
VIDEO_SESSIONS_LOCK = threading.Lock()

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


def _parse_session_uuid(session_id: str) -> str:
    """Validate that session_id is a canonical UUID string to prevent path traversal."""
    try:
        parsed = uuid.UUID(session_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail="Invalid session_id UUID",
        ) from exc
    return str(parsed)


def _evict_oldest_sessions_if_needed() -> None:
    """Keep in-memory session registry bounded (must be called under VIDEO_SESSIONS_LOCK)."""
    while len(VIDEO_SESSIONS) >= MAX_VIDEO_SESSIONS:
        oldest_id = next(iter(VIDEO_SESSIONS))
        evicted = VIDEO_SESSIONS.pop(oldest_id)
        staging_dir = evicted.get("staging_dir")
        if isinstance(staging_dir, str) and staging_dir:
            shutil.rmtree(staging_dir, ignore_errors=True)


@router.post(
    "/video/upload-session",
    response_model=VideoUploadSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def stage_video_upload_session(
    payload: VideoUploadSessionRequest,
) -> VideoUploadSessionResponse:
    """Validate clip metadata and stage a disk-backed video upload session."""
    session_id = str(uuid.uuid4())
    chunk_count = math.ceil(payload.file_size_bytes / payload.chunk_size_bytes)
    staging_dir = tempfile.mkdtemp(prefix="shuttlecoach_video_")

    with VIDEO_SESSIONS_LOCK:
        _evict_oldest_sessions_if_needed()
        VIDEO_SESSIONS[session_id] = {
            "session_id": session_id,
            "filename": payload.filename,
            "content_type": payload.content_type,
            "file_size_bytes": payload.file_size_bytes,
            "chunk_size_bytes": payload.chunk_size_bytes,
            "chunk_count": chunk_count,
            "staging_dir": staging_dir,
            "chunks": {},
            "status": "staged",
            "progress_pct": 0,
            "events": [],
            "error": None,
            "calibration_points": payload.court_calibration_points,
            "camera_angle": payload.camera_angle,
        }

    return VideoUploadSessionResponse(
        session_id=session_id,
        status="staged_v2_preview",
        max_size_bytes=MAX_VIDEO_SIZE_BYTES,
        chunk_count=chunk_count,
        supported_codecs=["H.264/MP4"],
        pipeline_roadmap=CV01_PIPELINE_ROADMAP,
    )


@router.put(
    "/video/upload-session/{session_id}/chunks/{chunk_idx}",
    response_model=VideoChunkUploadResponse,
)
async def upload_video_chunk(
    session_id: str,
    chunk_idx: int,
    request: Request,
) -> VideoChunkUploadResponse:
    """Stream a single binary video chunk directly to the session's staging directory."""
    sid = _parse_session_uuid(session_id)

    with VIDEO_SESSIONS_LOCK:
        session = VIDEO_SESSIONS.get(sid)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Video upload session not found",
            )
        chunk_count = int(session["chunk_count"])
        if chunk_idx < 0 or chunk_idx >= chunk_count:
            raise HTTPException(
                status_code=422,
                detail="chunk_idx out of range",
            )
        staging_dir = str(session["staging_dir"])
        declared_size = int(session["file_size_bytes"])

    body = await request.body()
    if not body:
        raise HTTPException(
            status_code=422,
            detail="Chunk payload must not be empty",
        )

    chunk_len = len(body)
    if chunk_len > MAX_VIDEO_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Chunk exceeds maximum 50 MB video limit",
        )

    with VIDEO_SESSIONS_LOCK:
        session = VIDEO_SESSIONS.get(sid)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Video upload session not found",
            )
        total_excl = sum(
            sz for idx, sz in session["chunks"].items() if idx != chunk_idx
        )
        if (total_excl + chunk_len) > MAX_VIDEO_SIZE_BYTES or (
            total_excl + chunk_len
        ) > declared_size:
            raise HTTPException(
                status_code=413,
                detail="Total uploaded bytes exceed declared or 50 MB limit",
            )

    staging_root = Path(staging_dir).resolve()
    chunk_path = (staging_root / f"chunk_{chunk_idx:06d}.part").resolve()
    if not chunk_path.is_relative_to(staging_root):
        raise HTTPException(
            status_code=422,
            detail="Invalid chunk path",
        )

    chunk_path.write_bytes(body)

    with VIDEO_SESSIONS_LOCK:
        session = VIDEO_SESSIONS.get(sid)
        if session is None:
            chunk_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Video upload session not found",
            )
        session["chunks"][chunk_idx] = chunk_len
        session["status"] = "uploading"
        total_received_bytes = sum(session["chunks"].values())
        received_chunks = len(session["chunks"])
        session["progress_pct"] = min(
            50, max(1, int((received_chunks / chunk_count) * 50))
        )

    return VideoChunkUploadResponse(
        session_id=sid,
        chunk_idx=chunk_idx,
        received_bytes=chunk_len,
        total_received_bytes=total_received_bytes,
        received_chunks=received_chunks,
        total_chunks=chunk_count,
    )


@router.post(
    "/video/upload-session/{session_id}/finalize",
    response_model=VideoFinalizeResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def finalize_video_upload(
    session_id: str,
    background_tasks: BackgroundTasks,
) -> VideoFinalizeResponse:
    """Assemble staged chunks on disk and enqueue bounded-memory CV background task."""
    sid = _parse_session_uuid(session_id)

    with VIDEO_SESSIONS_LOCK:
        session = VIDEO_SESSIONS.get(sid)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Video upload session not found",
            )
        if not session["chunks"]:
            raise HTTPException(
                status_code=422,
                detail="No chunks uploaded for this session",
            )
        chunk_indices = sorted(session["chunks"].keys())
        staging_dir = str(session["staging_dir"])
        filename = str(session["filename"])
        chunk_count = int(session["chunk_count"])
        calibration_points = session["calibration_points"]
        camera_angle = str(session.get("camera_angle", "court_level"))

    staging_root = Path(staging_dir).resolve()
    ext = ".mov" if filename.lower().endswith(".mov") else ".mp4"
    assembled_path = (staging_root / f"assembled{ext}").resolve()
    if not assembled_path.is_relative_to(staging_root):
        raise HTTPException(
            status_code=422,
            detail="Invalid assembled clip path",
        )

    total_bytes = 0
    with open(assembled_path, "wb") as out_fh:
        for idx in chunk_indices:
            part_path = (staging_root / f"chunk_{idx:06d}.part").resolve()
            if not part_path.is_relative_to(staging_root) or not part_path.exists():
                raise HTTPException(
                    status_code=422,
                    detail="Missing staged chunk during assembly",
                )
            with open(part_path, "rb") as part_fh:
                while True:
                    buf = part_fh.read(_COPY_BUFFER_BYTES)
                    if not buf:
                        break
                    out_fh.write(buf)
                    total_bytes += len(buf)
            part_path.unlink(missing_ok=True)

    with VIDEO_SESSIONS_LOCK:
        session = VIDEO_SESSIONS.get(sid)
        if session is not None:
            session["status"] = "processing"
            session["progress_pct"] = 60

    background_tasks.add_task(
        process_video_session,
        sid,
        str(assembled_path),
        str(staging_root),
        VIDEO_SESSIONS,
        VIDEO_SESSIONS_LOCK,
        calibration_points,
        camera_angle,
    )

    return VideoFinalizeResponse(
        session_id=sid,
        status="processing",
        total_bytes=total_bytes,
        total_chunks=chunk_count,
    )


@router.get(
    "/video/sessions/{session_id}",
    response_model=VideoSessionStatusResponse,
)
def get_video_session_status(session_id: str) -> VideoSessionStatusResponse:
    """Return current processing progress and extracted tactical timeline events."""
    sid = _parse_session_uuid(session_id)

    with VIDEO_SESSIONS_LOCK:
        session = VIDEO_SESSIONS.get(sid)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Video upload session not found",
            )
        return VideoSessionStatusResponse(
            session_id=sid,
            status=session["status"],
            progress_pct=session["progress_pct"],
            received_chunks=len(session["chunks"]),
            total_chunks=session["chunk_count"],
            events=list(session["events"]),
            error=session["error"],
        )
