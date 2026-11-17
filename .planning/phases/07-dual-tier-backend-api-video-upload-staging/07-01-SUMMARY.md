---
phase: 07-dual-tier-backend-api-video-upload-staging
plan: 01
subsystem: api
tags: [fastapi, uvicorn, httpx, pydantic, cors, telemetry, onnx-registry]

requires:
  - phase: 04-onnx-export-quantization-browser-inference
    provides: models/onnx/manifest.json with model_version, byte sizes, and SHA-256 checksums
provides:
  - FastAPI Tier-2 microservice under src/api/
  - Dynamic GET /api/v1/health and GET /api/v1/model/latest endpoints
  - Bounded zero-PII POST /api/v1/telemetry/batch endpoint with deque(maxlen=500)
  - Explicit CORSMiddleware origin allowlist (no wildcard)
affects: [07-02-PLAN]

tech-stack:
  added: [fastapi, uvicorn, httpx]
  patterns: [FastAPI application factory, Pydantic v2 extra="forbid" zero-PII contracts, dynamic manifest.json loading]

key-files:
  created:
    - src/api/__init__.py
    - src/api/schemas.py
    - src/api/routes/__init__.py
    - src/api/routes/model.py
    - src/api/routes/telemetry.py
    - src/api/main.py
    - tests/test_api.py
  modified:
    - pyproject.toml
    - uv.lock

key-decisions:
  - "Resolved SHUTTLECOACH_MANIFEST_PATH dynamically inside load_onnx_manifest() so tests can override manifest path without reloading modules"
  - "Enforced extra='forbid' and allow_inf_nan=False on TelemetryEvent and TelemetryBatchRequest to guarantee zero-PII ingestion"

patterns-established:
  - "Tier-2 FastAPI routes mounted under /api/v1 via create_app() factory in src/api/main.py"
  - "Explicit CORS origin allowlist defaulting to localhost:5173 and localhost:4173 with wildcard '*' filtered out"

requirements-completed: [TIER2-01, TIER2-02]

duration: 2min
completed: 2026-11-17
---

# Phase 7 Plan 01: Tier-2 FastAPI Microservice Summary

**Foundational Tier-2 FastAPI microservice with dynamic `models/onnx/manifest.json` registry, bounded zero-PII telemetry ring buffer, explicit CORS allowlist, and 12 passing `pytest` tests**

## Performance

- **Duration:** 2 min
- **Started:** 2026-11-17T03:51:14Z
- **Completed:** 2026-11-17T03:53:00Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Added `fastapi`, `uvicorn[standard]`, and `httpx` via `uv add` with deterministic `uv.lock` pinning.
- Implemented `src/api/schemas.py` with Pydantic v2 contracts (`HealthResponse`, `ModelRegistryResponse`, `TelemetryEvent`, `TelemetryBatchRequest`, `TelemetryBatchResponse`) enforcing `extra="forbid"` and `allow_inf_nan=False`.
- Implemented `GET /api/v1/health`, `GET /api/v1/model/latest` (dynamically reading `models/onnx/manifest.json`), `POST /api/v1/telemetry/batch` (202 Accepted, `<= 50` events, bounded `deque(maxlen=500)`), and explicit `CORSMiddleware` allowlisting.
- Added `tests/test_api.py` covering health (ok & degraded), dynamic manifest checksums, zero-PII rejection, batch bounds, ring buffer cap, and CORS preflight behavior (12/12 passing).

## Task Commits

Each task was committed atomically:

1. **Task 1: Add FastAPI backend dependencies via uv and create API package scaffolding with Pydantic schemas** - `3b5f940` (feat)
2. **Task 2 (RED): Add failing tests for Tier-2 FastAPI service** - `aa43018` (test)
3. **Task 2 (GREEN): Implement FastAPI app, dynamic model registry, and bounded telemetry** - `6ff92a7` (feat)

## Files Created/Modified
- `pyproject.toml`, `uv.lock` - Added `fastapi`, `uvicorn[standard]`, and `httpx` dependencies
- `src/api/__init__.py`, `src/api/routes/__init__.py` - Package initialization
- `src/api/schemas.py` - Pydantic v2 schemas with `extra="forbid"` zero-PII validation
- `src/api/routes/model.py` - Dynamic `load_onnx_manifest()` and `GET /api/v1/model/latest`
- `src/api/routes/telemetry.py` - `TELEMETRY_BUFFER` (`deque(maxlen=500)`) and `POST /api/v1/telemetry/batch`
- `src/api/main.py` - `create_app()`, `get_allowed_origins()`, `CORSMiddleware`, `GET /api/v1/health`, router mounting
- `tests/test_api.py` - 12 automated `TestClient` tests

## Decisions Made
- Checked `SHUTTLECOACH_MANIFEST_PATH` dynamically inside `_resolve_manifest_path()` so tests can isolate missing/custom manifests via `monkeypatch.setenv` without module reloads.
- Kept `allow_credentials=False` and filtered out any `"*"` entry in `ALLOWED_ORIGINS` to uphold T-07-01 CORS hardening.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `src/api/` foundation is ready for Plan `07-02` to add `POST /api/v1/video/upload-session`, OpenAPI 3.1 contract verification, and the frontend `tier2Client.ts` + `SettingsDrawer.tsx` integration.

## Self-Check: PASSED

- Verified `src/api/main.py`, `src/api/schemas.py`, `src/api/routes/model.py`, `src/api/routes/telemetry.py`, `tests/test_api.py`, and `.planning/phases/07-dual-tier-backend-api-video-upload-staging/07-01-SUMMARY.md` exist.
- Verified commits `3b5f940`, `aa43018`, and `6ff92a7` exist in `git log`.
- Verified `.venv/bin/pytest tests/test_api.py -q` passes (12 passed).

---
*Phase: 07-dual-tier-backend-api-video-upload-staging*
*Completed: 2026-11-17*
