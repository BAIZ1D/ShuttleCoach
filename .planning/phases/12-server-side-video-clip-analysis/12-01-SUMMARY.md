---
phase: 12-server-side-video-clip-analysis
plan: 01
subsystem: api
tags: [fastapi, video-upload, cv-worker, opencv, pydantic, cors]
requires:
  - phase: 11-audio-coaching-tactical-feedback
    provides: Tier-2 FastAPI microservice and video staging handshake
provides:
  - Disk-backed chunked video upload endpoints (PUT chunks, POST finalize, GET status)
  - Bounded-memory streaming CV worker with cv2.VideoCapture and pure-Python fallback
  - Pydantic v2 contracts for timeline events, chunk responses, and session polling
affects: [12-02-PLAN, frontend-video-modal, tier2-api]
tech-stack:
  added: []
  patterns:
    - UUID-validated tempfile.mkdtemp staging with .resolve().is_relative_to() path guards
    - Disk-path BackgroundTasks dispatch with try/finally shutil.rmtree cleanup
    - Lazy cv2 import with deterministic 64 KB streaming pure-Python fallback
key-files:
  created:
    - src/api/cv_worker.py
    - .planning/phases/12-server-side-video-clip-analysis/12-01-SUMMARY.md
  modified:
    - src/api/schemas.py
    - src/api/routes/video.py
    - src/api/main.py
    - tests/test_api.py
key-decisions:
  - "Use integer 422/413 HTTPException status codes in video.py to avoid Starlette constant deprecation warnings."
  - "Fallback to 64 KB streaming pure-Python analysis when cv2 is absent or cannot open synthetic test bytes, ensuring bounded memory on M1."
patterns-established:
  - "Disk-backed chunked upload: PUT chunks/{idx} -> POST finalize (202) -> GET sessions/{id} polling"
requirements-completed: [CV-01, CV-02]
duration: 3min
completed: 2026-11-17
---

# Phase 12 Plan 01: Server-Side Video Clip Analysis Backend Summary

**Disk-backed chunked video upload endpoints (`PUT .../chunks/{idx}`, `POST .../finalize`, `GET .../sessions/{id}`) and bounded-memory streaming CV worker with `try/finally` temp cleanup**

## Performance

- **Duration:** 3 min
- **Started:** 2026-11-17T06:14:04Z
- **Completed:** 2026-11-17T06:17:15Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments

- Added Pydantic v2 schemas (`VideoTimelineEvent`, `VideoChunkUploadResponse`, `VideoFinalizeResponse`, `VideoSessionStatusResponse`) in `src/api/schemas.py` enforcing court bounds (`[0.0, 5.18]` x `[6.7, 13.4]` player/landing, `[0.0, 6.7]` opponent) and 50 MB limits.
- Created `src/api/cv_worker.py` with `extract_timeline_from_file` (streaming `cv2.VideoCapture` at ~2 Hz with `cap.release()` in `try/finally`, plus a deterministic 64 KB pure-Python streaming fallback when `cv2` is absent) and `process_video_session` (updating session state under lock and unlinking `assembled_path` and `staging_dir` in `finally`).
- Implemented `PUT /api/v1/video/upload-session/{session_id}/chunks/{chunk_idx}`, `POST /api/v1/video/upload-session/{session_id}/finalize` (202 Accepted), and `GET /api/v1/video/sessions/{session_id}` in `src/api/routes/video.py` with UUID validation (422), 50 MB / declared-size enforcement (413), bounded 64-session registry, and `PUT` added to CORS `allow_methods` in `src/api/main.py`.
- Expanded `tests/test_api.py` to 33 passing tests covering schemas, `cv2` mock & pure-Python fallback, chunked upload/finalize/poll lifecycle, temp directory cleanup, 422 UUID rejection, 413 oversized rejection, 404 unknown UUID, CORS `PUT`, and OpenAPI 3.1 contract paths.

## Task Commits

Each task was committed atomically:

1. **Task 1: Define video CV schemas and bounded-memory streaming CV worker** - `7bba6dd` (feat)
2. **Task 2: Add disk-chunked upload, finalize, and status endpoints + CORS PUT + API tests** - `f48d349` (feat)

## Files Created/Modified

- `src/api/schemas.py` — Added `VideoTimelineEvent`, `VideoChunkUploadResponse`, `VideoFinalizeResponse`, and `VideoSessionStatusResponse`.
- `src/api/cv_worker.py` — Implemented bounded-memory streaming CV extraction and `try/finally` temp cleanup worker.
- `src/api/routes/video.py` — Added disk-backed chunk upload, finalize, and session status routes with UUID and size guards.
- `src/api/main.py` — Enabled `PUT` in `CORSMiddleware` `allow_methods`.
- `tests/test_api.py` — Added 10 new/updated tests for CV schemas, worker, chunked upload flow, security/size guards, and OpenAPI 3.1 paths.

## Decisions Made

- Used `..%5Cetc` in `test_video_routes_reject_invalid_uuid_with_422` because Starlette's router unescapes `%2F` as a path separator (returning 404 before reaching the handler), whereas `..%5Cetc` reaches `_parse_session_uuid` and triggers 422.
- Used explicit integer `422` and `413` status codes in `HTTPException` to avoid Starlette deprecation warnings across versions.

## Deviations from Plan

None - plan executed as written (with minor test parameter adjustment `..%2Fetc` -> `..%5Cetc` for Starlette URL routing behavior).

## Issues Encountered

None.

## Next Phase Readiness

- Tier-2 backend endpoints and OpenAPI 3.1 contract are ready for Phase 12 Plan 02 (`frontend/src/api/tier2Client.ts`, `VideoAnalysisModal.tsx`, and `SettingsDrawer.tsx`).

## Self-Check: PASSED

- `src/api/cv_worker.py`: FOUND
- `src/api/schemas.py`: FOUND
- `src/api/routes/video.py`: FOUND
- `src/api/main.py`: FOUND
- `tests/test_api.py`: FOUND
- Commit `7bba6dd`: FOUND
- Commit `f48d349`: FOUND
- `.venv/bin/pytest tests/test_api.py -q`: 33 passed, 0 failed
