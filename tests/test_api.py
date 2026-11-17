"""Automated tests for the ShuttleCoach SEA Tier-2 FastAPI microservice."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.api.main import app, create_app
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
