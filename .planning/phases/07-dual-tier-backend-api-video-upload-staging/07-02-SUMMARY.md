---
phase: 07-dual-tier-backend-api-video-upload-staging
plan: 02
subsystem: api, ui
tags: [fastapi, pydantic, openapi-3.1, video-staging, sendbeacon, telemetry, pwa, vitest]

requires:
  - phase: 07-dual-tier-backend-api-video-upload-staging
    plan: 01
    provides: FastAPI Tier-2 app factory, CORS allowlist, GET /api/v1/model/latest, POST /api/v1/telemetry/batch
provides:
  - POST /api/v1/video/upload-session staging endpoint with 50MB/MP4/MOV/calibration validation and CV-01 roadmap
  - OpenAPI 3.1 contract verified across all 4 Tier-2 endpoints
  - Non-blocking frontend/src/api/tier2Client.ts with offline no-op, AbortSignal.timeout(2500), <= 50 event sendBeacon flush
  - Opt-in Anonymous Telemetry toggle (default OFF) and Video Analysis (v2 Preview) staging UI in SettingsDrawer.tsx
affects: [phase-08-documentation, future-v2-cv01-pipeline]

tech-stack:
  added: []
  patterns: [non-blocking Tier-2 sync client with offline no-op, navigator.sendBeacon pagehide flush, strict opt-in localStorage toggle, RequestValidationError non-finite float sanitization]

key-files:
  created:
    - src/api/routes/video.py
    - frontend/src/api/tier2Client.ts
    - frontend/src/api/tier2Client.test.ts
  modified:
    - src/api/schemas.py
    - src/api/main.py
    - tests/test_api.py
    - frontend/src/hooks/useTacticalBoard.ts
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
    - frontend/src/App.tsx

key-decisions:
  - "Sanitized non-finite floats (NaN/Infinity) in FastAPI RequestValidationError responses via custom exception handler so Pydantic allow_inf_nan=False returns clean 422 JSON instead of 500 ValueError"
  - "Kept Tier-2 integration strictly optional and non-blocking: empty VITE_API_BASE_URL or navigator.onLine === false results in zero network calls"
  - "Placed Anonymous Telemetry (Opt-In, default OFF) and Video Analysis (v2 Preview) inside SettingsDrawer.tsx to preserve 90%+ uncluttered court board and 92,538B gzipped main shell (<= 204,800B budget)"

patterns-established:
  - "Frontend Tier-2 network calls always guard on canAttemptNetwork() and wrap fetch/sendBeacon in try/catch"

requirements-completed: [TIER2-01, TIER2-02, TIER2-03]

duration: 5min
completed: 2026-11-17
---

# Phase 7 Plan 02: Video Upload Staging & Frontend Tier-2 Sync Summary

**`POST /api/v1/video/upload-session` v2 staging endpoint with OpenAPI 3.1 verification, non-blocking `tier2Client.ts` sync adapter (`sendBeacon` + `AbortSignal.timeout`), and opt-in telemetry + Video Analysis (v2 Preview) UI in `SettingsDrawer.tsx`**

## Performance

- **Duration:** 5 min
- **Started:** 2026-11-17T03:53:42Z
- **Completed:** 2026-11-17T03:58:11Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments
- Implemented `VideoUploadSessionRequest`, `PipelineStage`, and `VideoUploadSessionResponse` in `src/api/schemas.py` (`MAX_VIDEO_SIZE_BYTES = 52_428_800`, path-traversal filename rejection, `Literal["video/mp4", "video/quicktime"]`, 4-point court calibration validation, `extra="forbid"`, `allow_inf_nan=False`).
- Created `src/api/routes/video.py` (`POST /api/v1/video/upload-session`, HTTP 201 `staged_v2_preview` with 4-stage `CV-01` pipeline roadmap) and mounted it in `src/api/main.py`.
- Added 11 backend & OpenAPI 3.1 contract tests in `tests/test_api.py` (all 23 backend tests passing).
- Created `frontend/src/api/tier2Client.ts` and `frontend/src/api/tier2Client.test.ts` covering offline/unconfigured no-ops, `AbortSignal.timeout(2500)` model checks, `<= 50` anonymous event buffering + `navigator.sendBeacon` flush, and client-side 50MB video staging validation (4/4 Vitest passing).
- Wired `telemetryOptIn` (default `false`), `pagehide` beacon flush, and non-blocking `checkLatestModel()` into `frontend/src/hooks/useTacticalBoard.ts`, `SettingsDrawer.tsx`, `App.tsx`, and `SettingsDrawer.test.tsx`.
- Verified `npx tsc --noEmit`, `npx vitest run` (12 files, 55 tests passing), `npm run build`, and main-shell gzipped size `92,538` bytes (`<= 204,800` bytes).

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement POST /api/v1/video/upload-session staging endpoint and OpenAPI 3.1 contract tests** - `41f6317` (feat)
2. **Task 2: Create non-blocking frontend/src/api/tier2Client.ts and unit tests** - `36866cd` (feat)
3. **Task 3: Wire opt-in telemetry toggle and v2 Video Analysis Preview into SettingsDrawer, useTacticalBoard, and App** - `94135a5` (feat)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Sanitized non-finite floats in FastAPI `RequestValidationError` handler**
- **Found during:** Task 1 (`test_video_upload_session_calibration_points_and_extra_fields`)
- **Issue:** When JSON contained `NaN` for `court_calibration_points`, Pydantic v2 (`allow_inf_nan=False`) correctly rejected it, but FastAPI's default `RequestValidationError` handler called `json.dumps` on `exc.errors()` containing `float('nan')`, raising `ValueError: Out of range float values are not JSON compliant: nan`.
- **Fix:** Added a `RequestValidationError` exception handler in `src/api/main.py` using `_sanitize_validation_value()` + `jsonable_encoder()` so non-finite floats are serialized cleanly in HTTP 422 responses.
- **Files modified:** `src/api/main.py`
- **Commit:** `41f6317`

## Issues Encountered

None.

## User Setup Required

None - Tier-2 backend sync is optional (`VITE_API_BASE_URL` unset by default) and the PWA operates 100% offline.

## Self-Check: PASSED

- Verified `src/api/routes/video.py`, `frontend/src/api/tier2Client.ts`, `frontend/src/api/tier2Client.test.ts`, and `.planning/phases/07-dual-tier-backend-api-video-upload-staging/07-02-SUMMARY.md` exist.
- Verified commits `41f6317`, `36866cd`, and `94135a5` exist in `git log`.
- Verified `.venv/bin/pytest tests/test_api.py -q` (23 passed), `cd frontend && npx tsc --noEmit && npx vitest run` (55 passed), `npm run build`, and main-shell gzipped size (`92,538` bytes <= `204,800` bytes).

---
*Phase: 07-dual-tier-backend-api-video-upload-staging*
*Completed: 2026-11-17*
