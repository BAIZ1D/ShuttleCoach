"""Automated tests for the ShuttleCoach SEA Tier-2 FastAPI microservice."""

import json
import math
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.api.main import DEFAULT_API_PORT, app, create_app, get_allowed_origins
from src.api.routes.telemetry import TELEMETRY_BUFFER

MANIFEST_FILE = Path(__file__).resolve().parents[1] / "models" / "onnx" / "manifest.json"


@pytest.fixture(autouse=True)
def clear_telemetry_buffer():
    """Ensure telemetry ring buffer starts clean for every test."""
    TELEMETRY_BUFFER.clear()
    yield
    TELEMETRY_BUFFER.clear()


def _valid_event(round_num: int = 1) -> dict:
    return {
        "persona": "INA",
        "incoming_stroke_code": 10,
        "recommended_stroke_code": 2,
        "ball_round": round_num,
        "inference_ms": 14.5,
        "offline_mode": False,
    }


def test_health_returns_ok_and_dynamic_manifest_version():
    """GET /api/v1/health returns 200 with status=ok and manifest model_version."""
    expected_manifest = json.loads(MANIFEST_FILE.read_text(encoding="utf-8"))
    with TestClient(app) as client:
        resp = client.get("/api/v1/health")

    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["manifest_available"] is True
    assert data["model_version"] == expected_manifest["model_version"]
    assert data["telemetry_buffered"] == 0


def test_health_returns_degraded_when_manifest_missing(monkeypatch, tmp_path):
    """GET /api/v1/health returns degraded status when manifest.json is missing."""
    monkeypatch.setenv("SHUTTLECOACH_MANIFEST_PATH", str(tmp_path / "missing.json"))
    test_app = create_app()
    with TestClient(test_app) as client:
        resp = client.get("/api/v1/health")

    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "degraded"
    assert data["manifest_available"] is False
    assert data["model_version"] is None


def test_model_latest_matches_onnx_manifest():
    """GET /api/v1/model/latest returns dynamic metadata and SHA-256 checksums."""
    expected_manifest = json.loads(MANIFEST_FILE.read_text(encoding="utf-8"))
    with TestClient(app) as client:
        resp = client.get("/api/v1/model/latest")

    assert resp.status_code == 200
    data = resp.json()
    assert data["model_version"] == expected_manifest["model_version"]
    assert data["total_onnx_bytes"] == expected_manifest["total_onnx_bytes"]

    for model_key in ("stroke_classifier", "landing_mlp", "win_predictor"):
        assert data["models"][model_key]["sha256"] == expected_manifest["models"][model_key]["sha256"]
        assert data["models"][model_key]["size_bytes"] == expected_manifest["models"][model_key]["size_bytes"]

    assert data["policy_config"]["sha256"] == expected_manifest["policy_config"]["sha256"]


def test_telemetry_batch_accepts_valid_anonymous_events():
    """POST /api/v1/telemetry/batch accepts 1..50 anonymous events with 202."""
    with TestClient(app) as client:
        resp = client.post(
            "/api/v1/telemetry/batch",
            json={"events": [_valid_event(1), _valid_event(2)]},
        )

    assert resp.status_code == 202
    data = resp.json()
    assert data["status"] == "accepted"
    assert data["accepted_count"] == 2
    assert data["buffer_size"] == 2


@pytest.mark.parametrize(
    "pii_key,pii_value",
    [
        ("user_id", "player-123"),
        ("device_id", "ios-abc"),
        ("email", "coach@example.com"),
        ("ip_address", "192.168.1.10"),
        ("latitude", -6.2088),
    ],
)
def test_telemetry_batch_rejects_pii_and_extra_fields(pii_key, pii_value):
    """POST /api/v1/telemetry/batch rejects any extra or PII fields with 422."""
    event = _valid_event(1)
    event[pii_key] = pii_value
    with TestClient(app) as client:
        resp = client.post("/api/v1/telemetry/batch", json={"events": [event]})

    assert resp.status_code == 422


def test_telemetry_batch_rejects_empty_and_oversized_batches():
    """POST /api/v1/telemetry/batch rejects 0 events and > 50 events with 422."""
    with TestClient(app) as client:
        empty_resp = client.post("/api/v1/telemetry/batch", json={"events": []})
        oversized_resp = client.post(
            "/api/v1/telemetry/batch",
            json={"events": [_valid_event(i + 1) for i in range(51)]},
        )

    assert empty_resp.status_code == 422
    assert oversized_resp.status_code == 422


def test_telemetry_buffer_stays_bounded():
    """TELEMETRY_BUFFER remains bounded at <= 500 entries across repeated batches."""
    batch = {"events": [_valid_event(i + 1) for i in range(50)]}
    with TestClient(app) as client:
        for _ in range(12):  # 12 * 50 = 600 events submitted
            resp = client.post("/api/v1/telemetry/batch", json=batch)
            assert resp.status_code == 202

    assert len(TELEMETRY_BUFFER) == 500


def test_cors_allows_configured_origin_and_blocks_untrusted():
    """CORS allows localhost:5173 and does not return allow-origin for evil.example."""
    with TestClient(app) as client:
        allowed_preflight = client.options(
            "/api/v1/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        blocked_preflight = client.options(
            "/api/v1/health",
            headers={
                "Origin": "https://evil.example",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert allowed_preflight.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert "access-control-allow-origin" not in blocked_preflight.headers


def test_cors_allows_github_pages_origin_and_blocks_untrusted():
    """CORS allows https://baiz1d.github.io on OPTIONS and GET, and blocks untrusted origins."""
    gh_pages_origin = "https://baiz1d.github.io"
    with TestClient(app) as client:
        preflight = client.options(
            "/api/v1/health",
            headers={
                "Origin": gh_pages_origin,
                "Access-Control-Request-Method": "GET",
            },
        )
        get_resp = client.get(
            "/api/v1/health",
            headers={"Origin": gh_pages_origin},
        )
        blocked_preflight = client.options(
            "/api/v1/health",
            headers={
                "Origin": "https://evil.example.com",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == gh_pages_origin
    assert get_resp.status_code == 200
    assert get_resp.headers.get("access-control-allow-origin") == gh_pages_origin
    assert "access-control-allow-origin" not in blocked_preflight.headers


def test_allowed_origins_rejects_wildcard_and_port_pinned_6251(monkeypatch):
    """ALLOWED_ORIGINS=* is rejected by get_allowed_origins() and DEFAULT_API_PORT stays 6251."""
    monkeypatch.setenv("ALLOWED_ORIGINS", "*, https://extra.example.org")
    origins = get_allowed_origins()
    assert "*" not in origins
    assert "https://baiz1d.github.io" in origins
    assert "https://extra.example.org" in origins
    assert DEFAULT_API_PORT == 6251


@pytest.mark.parametrize(
    "filename,content_type,file_size_bytes,chunk_size_bytes",
    [
        ("rally-sample.mp4", "video/mp4", 12_582_912, 1_048_576),
        ("MATCH_CLIP.MOV", "video/quicktime", 52_428_800, 1_048_576),
    ],
)
def test_video_upload_session_accepts_valid_mp4_and_mov(
    filename, content_type, file_size_bytes, chunk_size_bytes
):
    """POST /api/v1/video/upload-session stages valid MP4/MOV <= 50MB and returns 201."""
    with TestClient(app) as client:
        resp = client.post(
            "/api/v1/video/upload-session",
            json={
                "filename": filename,
                "content_type": content_type,
                "file_size_bytes": file_size_bytes,
                "chunk_size_bytes": chunk_size_bytes,
            },
        )

    assert resp.status_code == 201
    data = resp.json()
    parsed_uuid = uuid.UUID(data["session_id"])
    assert str(parsed_uuid) == data["session_id"]
    assert data["status"] == "staged_v2_preview"
    assert data["max_size_bytes"] == 52_428_800
    assert data["chunk_count"] == math.ceil(file_size_bytes / chunk_size_bytes)
    assert data["supported_codecs"] == ["H.264/MP4"]
    assert len(data["pipeline_roadmap"]) == 4
    assert all(
        {"stage", "component", "description"} <= set(stage.keys())
        for stage in data["pipeline_roadmap"]
    )


def test_video_upload_session_calibration_points_and_extra_fields():
    """Accepts exactly 4 [x, y] float pairs; rejects 3/5 points, NaN/Inf, or extra keys."""
    valid_payload = {
        "filename": "court.mp4",
        "content_type": "video/mp4",
        "file_size_bytes": 2_097_152,
        "chunk_size_bytes": 1_048_576,
        "court_calibration_points": [
            [120.0, 80.5],
            [1160.0, 82.0],
            [1220.0, 680.0],
            [60.0, 678.5],
        ],
    }
    with TestClient(app) as client:
        ok_resp = client.post("/api/v1/video/upload-session", json=valid_payload)
        assert ok_resp.status_code == 201

        three_pts = {**valid_payload, "court_calibration_points": valid_payload["court_calibration_points"][:3]}
        assert client.post("/api/v1/video/upload-session", json=three_pts).status_code == 422

        five_pts = {
            **valid_payload,
            "court_calibration_points": valid_payload["court_calibration_points"] + [[500.0, 400.0]],
        }
        assert client.post("/api/v1/video/upload-session", json=five_pts).status_code == 422

        extra_key = {**valid_payload, "user_id": "coach-1"}
        assert client.post("/api/v1/video/upload-session", json=extra_key).status_code == 422

        nan_resp = client.post(
            "/api/v1/video/upload-session",
            content=json.dumps(
                {
                    **valid_payload,
                    "court_calibration_points": [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0], [7.0, 8.0]],
                }
            ).replace("8.0", "NaN"),
            headers={"Content-Type": "application/json"},
        )
        assert nan_resp.status_code == 422


@pytest.mark.parametrize(
    "payload",
    [
        {
            "filename": "too-big.mp4",
            "content_type": "video/mp4",
            "file_size_bytes": 52_428_801,
        },
        {
            "filename": "empty.mp4",
            "content_type": "video/mp4",
            "file_size_bytes": 0,
        },
        {
            "filename": "clip.webm",
            "content_type": "video/webm",
            "file_size_bytes": 1_048_576,
        },
        {
            "filename": "../secret.mp4",
            "content_type": "video/mp4",
            "file_size_bytes": 1_048_576,
        },
        {
            "filename": "dir/clip.mp4",
            "content_type": "video/mp4",
            "file_size_bytes": 1_048_576,
        },
        {
            "filename": "dir\\clip.mp4",
            "content_type": "video/mp4",
            "file_size_bytes": 1_048_576,
        },
        {
            "filename": "clip.avi",
            "content_type": "video/mp4",
            "file_size_bytes": 1_048_576,
        },
    ],
)
def test_video_upload_session_rejects_invalid_size_type_or_filename(payload):
    """Rejects > 50MB, <= 0 bytes, unsupported content types, and path-traversal filenames."""
    with TestClient(app) as client:
        resp = client.post("/api/v1/video/upload-session", json=payload)

    assert resp.status_code == 422


def test_openapi_31_contract_documents_all_tier2_paths():
    """FastAPI app.openapi() produces OpenAPI 3.1 schema with all 4 Tier-2 paths."""
    schema = app.openapi()
    assert schema["openapi"].startswith("3.1.")
    paths = set(schema["paths"].keys())
    expected_paths = {
        "/api/v1/health",
        "/api/v1/model/latest",
        "/api/v1/telemetry/batch",
        "/api/v1/video/upload-session",
        "/api/v1/video/upload-session/{session_id}/chunks/{chunk_idx}",
        "/api/v1/video/upload-session/{session_id}/finalize",
        "/api/v1/video/sessions/{session_id}",
    }
    assert expected_paths <= paths


def test_video_chunked_upload_finalize_and_poll():
    """Full chunked upload -> 202 finalize -> poll completed timeline & verify temp cleanup."""
    from src.api.routes.video import VIDEO_SESSIONS

    chunk0 = b"\x00\x00\x00\x18ftypmp42" + b"A" * 65_520
    chunk1 = b"B" * 65_536
    total_size = len(chunk0) + len(chunk1)

    with TestClient(app) as client:
        stage_resp = client.post(
            "/api/v1/video/upload-session",
            json={
                "filename": "rally.mp4",
                "content_type": "video/mp4",
                "file_size_bytes": total_size,
                "chunk_size_bytes": 65_536,
            },
        )
        assert stage_resp.status_code == 201
        session_id = stage_resp.json()["session_id"]
        staging_dir = Path(VIDEO_SESSIONS[session_id]["staging_dir"])
        assert staging_dir.exists()

        put0 = client.put(
            f"/api/v1/video/upload-session/{session_id}/chunks/0",
            content=chunk0,
            headers={"Content-Type": "application/octet-stream"},
        )
        assert put0.status_code == 200
        assert put0.json()["received_chunks"] == 1
        assert put0.json()["total_received_bytes"] == len(chunk0)

        put1 = client.put(
            f"/api/v1/video/upload-session/{session_id}/chunks/1",
            content=chunk1,
            headers={"Content-Type": "application/octet-stream"},
        )
        assert put1.status_code == 200
        assert put1.json()["received_chunks"] == 2
        assert put1.json()["total_received_bytes"] == total_size

        fin_resp = client.post(f"/api/v1/video/upload-session/{session_id}/finalize")
        assert fin_resp.status_code == 202
        assert fin_resp.json()["status"] == "processing"
        assert fin_resp.json()["total_bytes"] == total_size

        status_resp = client.get(f"/api/v1/video/sessions/{session_id}")
        assert status_resp.status_code == 200
        status_data = status_resp.json()
        assert status_data["status"] == "completed"
        assert status_data["progress_pct"] == 100
        assert 3 <= len(status_data["events"]) <= 6
        assert "staging_dir" not in status_data
        assert not staging_dir.exists()


@pytest.mark.parametrize("bad_id", ["not-a-uuid", "..%5Cetc", "12345"])
def test_video_routes_reject_invalid_uuid_with_422(bad_id):
    """PUT chunks, POST finalize, and GET status reject invalid/traversal session_ids with 422."""
    with TestClient(app) as client:
        assert (
            client.put(
                f"/api/v1/video/upload-session/{bad_id}/chunks/0",
                content=b"abc",
            ).status_code
            == 422
        )
        assert (
            client.post(f"/api/v1/video/upload-session/{bad_id}/finalize").status_code
            == 422
        )
        assert client.get(f"/api/v1/video/sessions/{bad_id}").status_code == 422


def test_video_routes_return_404_for_unknown_uuid():
    """Valid but unknown UUID returns 404 on chunk, finalize, and status endpoints."""
    unknown = str(uuid.uuid4())
    with TestClient(app) as client:
        assert (
            client.put(
                f"/api/v1/video/upload-session/{unknown}/chunks/0",
                content=b"abc",
            ).status_code
            == 404
        )
        assert (
            client.post(f"/api/v1/video/upload-session/{unknown}/finalize").status_code
            == 404
        )
        assert client.get(f"/api/v1/video/sessions/{unknown}").status_code == 404


def test_video_chunk_upload_rejects_oversized_with_413():
    """Chunk exceeding declared file_size_bytes or MAX_VIDEO_SIZE_BYTES returns 413."""
    with TestClient(app) as client:
        stage_resp = client.post(
            "/api/v1/video/upload-session",
            json={
                "filename": "small.mp4",
                "content_type": "video/mp4",
                "file_size_bytes": 100,
                "chunk_size_bytes": 65_536,
            },
        )
        assert stage_resp.status_code == 201
        session_id = stage_resp.json()["session_id"]

        oversized_resp = client.put(
            f"/api/v1/video/upload-session/{session_id}/chunks/0",
            content=b"X" * 101,
        )
        assert oversized_resp.status_code == 413


def test_cors_allows_put_for_chunked_upload():
    """CORS preflight allows PUT for chunked video uploads from localhost:5173."""
    with TestClient(app) as client:
        preflight = client.options(
            f"/api/v1/video/upload-session/{uuid.uuid4()}/chunks/0",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "PUT",
            },
        )
    assert preflight.status_code == 200
    assert "PUT" in preflight.headers.get("access-control-allow-methods", "")


def test_video_cv_schemas_validate_court_bounds():
    """VideoTimelineEvent and VideoSessionStatusResponse enforce court coordinate bounds."""
    from pydantic import ValidationError

    from src.api.schemas import VideoSessionStatusResponse, VideoTimelineEvent

    valid = VideoTimelineEvent(
        event_id=1,
        timestamp_s=0.5,
        ball_round=1,
        incoming_core_type_code=10,
        player_x_m=2.59,
        player_y_m=10.0,
        opponent_x_m=2.59,
        opponent_y_m=3.2,
        incoming_landing_x_m=2.59,
        incoming_landing_y_m=9.5,
        incoming_landing_zone=5,
        confidence=0.88,
    )
    status_resp = VideoSessionStatusResponse(
        session_id=str(uuid.uuid4()),
        status="completed",
        progress_pct=100,
        received_chunks=2,
        total_chunks=2,
        events=[valid],
    )
    assert status_resp.events[0].incoming_core_type_code == 10

    with pytest.raises(ValidationError):
        VideoTimelineEvent(
            event_id=1,
            timestamp_s=0.5,
            ball_round=1,
            incoming_core_type_code=10,
            player_x_m=6.0,  # out of [0.0, 5.18]
            player_y_m=10.0,
            opponent_x_m=2.59,
            opponent_y_m=3.2,
            incoming_landing_x_m=2.59,
            incoming_landing_y_m=9.5,
            incoming_landing_zone=5,
            confidence=0.88,
        )

    with pytest.raises(ValidationError):
        VideoTimelineEvent(
            event_id=1,
            timestamp_s=0.5,
            ball_round=1,
            incoming_core_type_code=10,
            player_x_m=2.59,
            player_y_m=5.0,  # out of [6.7, 13.4]
            opponent_x_m=2.59,
            opponent_y_m=3.2,
            incoming_landing_x_m=2.59,
            incoming_landing_y_m=9.5,
            incoming_landing_zone=5,
            confidence=0.88,
        )


def test_cv_worker_extract_and_cleanup(tmp_path):
    """extract_timeline_from_file returns valid events and process_video_session cleans up disk."""
    import threading

    from src.api.cv_worker import extract_timeline_from_file, process_video_session

    staging_dir = tmp_path / "staging_1"
    staging_dir.mkdir()
    clip_path = staging_dir / "assembled.mp4"
    clip_path.write_bytes(b"\x00\x00\x00\x18ftypmp42" + b"\xab\xcd\xef\x01" * 32_768)

    events = extract_timeline_from_file(
        str(clip_path),
        calibration_points=[(100.0, 80.0), (1180.0, 80.0), (1220.0, 680.0), (60.0, 680.0)],
    )
    assert 3 <= len(events) <= 6
    assert events[0].incoming_core_type_code == 10
    assert events[0].ball_round == 1

    session_id = str(uuid.uuid4())
    store = {
        session_id: {
            "status": "processing",
            "progress_pct": 60,
            "received_chunks": 1,
            "total_chunks": 1,
            "events": [],
            "error": None,
        }
    }
    lock = threading.Lock()
    process_video_session(session_id, str(clip_path), str(staging_dir), store, lock)

    assert store[session_id]["status"] == "completed"
    assert store[session_id]["progress_pct"] == 100
    assert len(store[session_id]["events"]) >= 3
    assert not clip_path.exists()
    assert not staging_dir.exists()


def test_cv_worker_cv2_branch_with_mock(monkeypatch, tmp_path):
    """extract_timeline_from_file uses cv2.VideoCapture when cv2 is importable and releases it."""
    import sys
    import types

    from src.api.cv_worker import extract_timeline_from_file

    clip_path = tmp_path / "mock.mp4"
    clip_path.write_bytes(b"fake-mp4-header")

    state = {"released": False, "reads": 0}

    class FakeFrame:
        def __init__(self, val: int):
            self.val = val

        def __sub__(self, other):
            return FakeDiff(abs(self.val - other.val))

    class FakeDiff:
        def __init__(self, diff_val: int):
            self.diff_val = diff_val

        def mean(self):
            return float(self.diff_val)

    class FakeCapture:
        def __init__(self, _path: str):
            pass

        def isOpened(self) -> bool:
            return True

        def get(self, prop_id: int) -> float:
            if prop_id == 5:  # CAP_PROP_FPS
                return 30.0
            return 0.0

        def read(self):
            state["reads"] += 1
            if state["reads"] > 90:
                return False, None
            # Spike at frames 15, 45, 75
            val = 200 if state["reads"] in (15, 45, 75) else 10
            return True, FakeFrame(val)

        def release(self) -> None:
            state["released"] = True

    fake_cv2 = types.SimpleNamespace(
        CAP_PROP_FPS=5,
        VideoCapture=FakeCapture,
        absdiff=lambda a, b: a - b,
    )
    monkeypatch.setitem(sys.modules, "cv2", fake_cv2)

    events = extract_timeline_from_file(str(clip_path))
    assert state["released"] is True
    assert len(events) >= 3


def test_video_upload_session_camera_angle_validation():
    """POST /api/v1/video/upload-session defaults camera_angle to court_level, accepts high_angle, rejects invalid."""
    from src.api.routes.video import VIDEO_SESSIONS, VIDEO_SESSIONS_LOCK

    with TestClient(app) as client:
        # Default camera_angle -> court_level
        res_default = client.post(
            "/api/v1/video/upload-session",
            json={
                "filename": "match_default.mp4",
                "content_type": "video/mp4",
                "file_size_bytes": 1_048_576,
            },
        )
        assert res_default.status_code == 201
        sid_default = res_default.json()["session_id"]
        with VIDEO_SESSIONS_LOCK:
            assert VIDEO_SESSIONS[sid_default]["camera_angle"] == "court_level"

        # Explicit high_angle
        res_high = client.post(
            "/api/v1/video/upload-session",
            json={
                "filename": "match_high.mp4",
                "content_type": "video/mp4",
                "file_size_bytes": 1_048_576,
                "camera_angle": "high_angle",
            },
        )
        assert res_high.status_code == 201
        sid_high = res_high.json()["session_id"]
        with VIDEO_SESSIONS_LOCK:
            assert VIDEO_SESSIONS[sid_high]["camera_angle"] == "high_angle"

        # Invalid camera_angle -> 422
        res_invalid = client.post(
            "/api/v1/video/upload-session",
            json={
                "filename": "match_invalid.mp4",
                "content_type": "video/mp4",
                "file_size_bytes": 1_048_576,
                "camera_angle": "drone",
            },
        )
        assert res_invalid.status_code == 422
