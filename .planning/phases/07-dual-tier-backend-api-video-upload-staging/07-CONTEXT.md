# Phase 7: Dual-Tier Backend API & Video Upload Staging - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement the optional, lightweight FastAPI secondary-tier service (`src/api/`) for model registry distribution, anonymous telemetry ingestion, and v2 video clip upload staging, paired with a non-blocking client sync adapter (`frontend/src/api/tier2Client.ts`) and v2 video preview section inside `SettingsDrawer` — while preserving 100% offline PWA autonomy.

</domain>

<decisions>
## Implementation Decisions

### FastAPI Service Structure, Model Registry & Telemetry Storage
- **D-01 (`src/api/` Package Layout):** Organize the FastAPI service under `src/api/` (`main.py`, `schemas.py`, `routes/model.py`, `routes/telemetry.py`, `routes/video.py`), mirroring `src/data/` and `src/models/`.
- **D-02 (Dynamic `models/onnx/manifest.json` Registry):** `GET /api/v1/health` and `GET /api/v1/model/latest` read `models/onnx/manifest.json` dynamically so model version, byte sizes, and SHA-256 checksums stay synchronized with Phase 4 exports.
- **D-03 (Bounded Ephemeral Telemetry Ingestion):** `POST /api/v1/telemetry/batch` accepts `<= 50` anonymized rally scenario events (`202 Accepted`), strictly validates zero PII/device IDs/geolocation via Pydantic (`extra="forbid"`), and stores counts in a bounded in-memory ring buffer without requiring an external database.
- **D-04 (Explicit CORS Allowlist):** Configure `CORSMiddleware` with explicit local/production origins (`http://localhost:5173`, `http://localhost:4173`, configurable `ALLOWED_ORIGINS` env var) rather than wildcard `*`.

### v2 Video Clip Upload Staging Contract
- **D-05 (Validated Staging Request):** `POST /api/v1/video/upload-session` validates `filename`, `content_type` (`video/mp4` | `video/quicktime`), `file_size_bytes <= 52428800` (50 MB), `chunk_size_bytes`, and optional 4-point court calibration coordinates.
- **D-06 (Staged Preview Contract Response):** Returns `session_id`, `status: "staged_v2_preview"`, `max_size_bytes`, `chunk_count`, `supported_codecs: ["H.264/MP4"]`, and `pipeline_roadmap` documenting the v2 CV-01 perception pipeline.
- **D-07 (OpenAPI 3.1 Verification):** Verify the FastAPI `app.openapi()` 3.1 contract and all endpoints with automated `pytest` tests in `tests/test_api.py`.

### Frontend Dual-Tier Sync & Video Staging UI
- **D-08 (Non-Blocking Silent Sync Client):** Implement `frontend/src/api/tier2Client.ts` as a best-effort client (`AbortSignal.timeout(2500)` on `GET /api/v1/model/latest`) that is a no-op when offline and never blocks UI or throws visible errors when the backend is unreachable.
- **D-09 (Opt-In Telemetry Toggle via `sendBeacon`):** Add an opt-in telemetry toggle (default OFF) in `SettingsDrawer.tsx`, buffering `<= 50` anonymous scenario events in memory and flushing via `navigator.sendBeacon` on `pagehide`.
- **D-10 (v2 Video Staging Preview in `SettingsDrawer`):** Place the "Video Analysis (v2 Preview)" staging section inside `SettingsDrawer.tsx` (keeping the 90%+ court board clean), displaying MP4/H.264 `<= 50MB` specs and allowing a non-blocking staging handshake test against `/api/v1/video/upload-session`.

### the agent's Discretion
- Exact Python package installation (`fastapi`, `uvicorn`, `httpx`) via `uv add` / `pyproject.toml` and `src/api/` internal helper structure.
- Exact `tier2Client.ts` base URL configuration (`VITE_API_BASE_URL` env var with graceful empty/disabled default when unset or offline).

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `models/onnx/manifest.json`: Contains `model_version`, `total_onnx_bytes`, and per-model SHA-256 checksums (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, `policy_config.json`).
- `frontend/src/components/SettingsDrawer.tsx`: Already houses match settings and offline/engine status; natural home for Opt-in Telemetry and v2 Video Preview sections.
- `frontend/src/hooks/useOfflineStatus.ts`: Tracks `navigator.onLine` and SW registration state.

### Established Patterns
- Pydantic v2 `BaseModel` with `ConfigDict` (`src/models/schema.py`).
- `uv` + `pyproject.toml` for Python dependencies and `pytest` under `tests/`.
- `Vitest` + React Testing Library in `frontend/`, keeping main-shell gzipped size `<= 204,800` bytes.

### Integration Points
- `src/api/`: New FastAPI package.
- `tests/test_api.py`: Automated FastAPI TestClient & OpenAPI 3.1 contract tests.
- `frontend/src/api/tier2Client.ts` + `SettingsDrawer.tsx`: Client-side model version check, opt-in telemetry beacon, and v2 video staging stub.

</code_context>

<specifics>
## Specific Ideas

- `SRS.md` specifies `GET /api/v1/model/latest`, `POST /api/v1/telemetry/batch` (`<= 50` events, `navigator.sendBeacon`, zero PII), and `POST /api/v1/video/upload-session` (MP4/H.264 `<= 50MB`).
- `05-CONTEXT.md` Deferred Ideas noted 4-point court calibration coordinates as part of the v2 CV perception pipeline — supporting optional `court_calibration_points` in the staging contract cleanly bridges v1 to v2.

</specifics>

<deferred>
## Deferred Ideas

- Actual video file byte upload storage and TrackNet/YOLOv8 inference (v2 `CV-01`).

</deferred>

---

*Phase: 07-Dual-Tier Backend API & Video Upload Staging*
*Context gathered: 2026-11-17*
