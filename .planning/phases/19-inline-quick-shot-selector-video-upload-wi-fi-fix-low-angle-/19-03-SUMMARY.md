---
phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle
plan: 03
subsystem: api
tags: [opencv, fastapi, pydantic, homography, computer-vision, pytest]

# Dependency graph
requires:
  - phase: 12-server-side-video-clip-analysis
    provides: Disk-chunked FastAPI video upload routes, VideoTimelineEvent Pydantic contract, and bounded-memory streaming CV worker skeleton
provides:
  - Headless OpenCV (`opencv-python-headless==5.1.0.95`) installed in the uv environment
  - Strict `camera_angle` (`'court_level' | 'high_angle'`) validation on `VideoUploadSessionRequest` and forwarding into `process_video_session`
  - Loopback `127.0.0.1:5173` and `127.0.0.1:4173` CORS origins in `src/api/main.py`
  - Low-angle behind-baseline ground-contact foot localization (`y + h`) with 4-point DLT homography (`cv2.getPerspectiveTransform`), aspect-aware (16:9 & 9:16) center-court ROI masking, observed per-half-court foot-depth calibration, derived shuttle landing/stroke inference, and 12-15 shot extraction in `src/api/cv_worker.py`
  - Wave-0 synthetic-video pytest suite (`tests/test_cv_worker.py`) and extended `tests/test_api.py`
affects: [phase-19-02, phase-19-04, video-analysis-dock, backend-cv]

# Tech tracking
tech-stack:
  added: [opencv-python-headless==5.1.0.95]
  patterns:
    - "Ground-contact bottom-edge foot projection (u = x + w/2, v = y + h) through 4-point DLT homography (cv2.getPerspectiveTransform)"
    - "Aspect-aware (16:9 & 9:16) center-court ROI polygon mask with upward headroom to preserve far-baseline players while suppressing adjacent courts/spectators"
    - "Observed per-half-court p10..p90 foot-depth calibration when explicit 4-point calibration is absent"
    - "O(1) bounded-memory streaming CV loop (360px downscale, ~4.5 Hz, 1,800 frames cap, 14 shots cap) with guaranteed try/finally temp-file unlink"

key-files:
  created:
    - tests/test_cv_worker.py
  modified:
    - pyproject.toml
    - uv.lock
    - src/api/schemas.py
    - src/api/routes/video.py
    - src/api/main.py
    - src/api/cv_worker.py
    - tests/test_api.py

key-decisions:
  - "Added upward headroom (-0.14h) on the center-court ROI mask while keeping strict lateral margins (0.05w far / 0.08w near) so far-baseline players' upper bodies are not clipped while sideline spectators remain masked."
  - "Added a capability guard (`has_full_cv2`) in `extract_timeline_from_file` so minimal mock `cv2` objects in legacy unit tests degrade gracefully to frame-diff mode while real OpenCV runs the full foot-contact DLT homography pipeline."

patterns-established:
  - "Canonical stroke codes across both real OpenCV inference and fallback templates aligned with models/onnx/policy_config.json (0=smash, 1=drop, 2=clear, 3=drive, 4=net shot, 5=lob, 6=push/rush, 7=defensive shot, 10=serve start)."

requirements-completed: [CV-19-01, CV-19-02]

# Metrics
duration: 4 min
completed: 2026-12-08
---

# Phase 19 Plan 03: OpenCV Low-Angle CV Projection & FastAPI Contract Summary

**Installed `opencv-python-headless` 5.1.0, wired `camera_angle` + loopback CORS in FastAPI, and upgraded `src/api/cv_worker.py` with ground-contact foot DLT homography, aspect-aware ROI masking, per-half-court depth calibration, and 14-shot canonical extraction verified by synthetic 16:9/9:16 MP4 tests.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-08T06:40:59Z
- **Completed:** 2026-12-08T06:45:24Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- Installed `opencv-python-headless==5.1.0.95` via `uv add` with cryptographic lockfile hashes in `uv.lock` and verified `import cv2` (`5.1.0`).
- Extended `VideoUploadSessionRequest` with `camera_angle: Literal["court_level", "high_angle"] = "court_level"` under `extra="forbid"`, stored and forwarded `camera_angle` in `src/api/routes/video.py`, and added `http://127.0.0.1:5173` and `http://127.0.0.1:4173` to `DEFAULT_ALLOWED_ORIGINS`.
- Rebuilt `src/api/cv_worker.py` with aspect-aware (`16:9` & `9:16`) `court_level`/`high_angle` preset trapezoids, center-court ROI masking, validated 4-point DLT homography, bottom-edge foot localization (`y + h`), observed per-half-court `p10..p90` foot-depth calibration, occlusion T-point decay, derived landing zones, canonical `policy_config.json` stroke inference, and bounded 360px / ~4.5 Hz / 1,800-frame / 14-shot extraction.
- Added `tests/test_cv_worker.py` (239 lines) with synthetic wooden-floor 16:9 and 9:16 MP4 clips and extended `tests/test_api.py`; all 97 pytest tests pass.

## Task Commits

Each task was committed atomically:

1. **Task 1: Install opencv-python-headless via uv and wire camera_angle + loopback CORS origins in FastAPI** - `cca5691` (feat)
2. **Task 2: Upgrade src/api/cv_worker.py with low-angle foot-contact OpenCV projection, aspect-aware ROI, depth calibration, and 12-15 shot extraction** - `4d5f277` (feat)
3. **Task 3: Create Wave-0 synthetic-video pytest suite (tests/test_cv_worker.py) and extend tests/test_api.py for camera_angle** - `7eb4ba1` (test)

## Files Created/Modified
- `pyproject.toml`, `uv.lock` - Added and locked `opencv-python-headless==5.1.0.95`.
- `src/api/schemas.py` - Added `camera_angle: Literal["court_level", "high_angle"] = "court_level"` to `VideoUploadSessionRequest`.
- `src/api/routes/video.py` - Stored `camera_angle` on staged sessions and forwarded it to `process_video_session`.
- `src/api/main.py` - Added `http://127.0.0.1:5173` and `http://127.0.0.1:4173` to `DEFAULT_ALLOWED_ORIGINS`.
- `src/api/cv_worker.py` - Implemented bounded-memory OpenCV ground-contact foot homography, aspect-aware ROI masking, depth calibration, derived landing/stroke inference, and canonical fallback templates.
- `tests/test_cv_worker.py` - Created synthetic 16:9 and 9:16 MP4 test suite verifying full-depth projection, sideline suppression, camera angle/calibration, shot cap, and corrupt-file cleanup.
- `tests/test_api.py` - Added `test_video_upload_session_camera_angle_validation`.

## Decisions Made
- Added `-0.14h` upward headroom on the center-court ROI mask while keeping strict `0.05w` (far) / `0.08w` (near) lateral margins so players standing at the far baseline retain full contours while adjacent courts/spectators remain masked.
- Preserved backward compatibility with minimal `cv2` mocks in `tests/test_api.py` via a `has_full_cv2` capability check before invoking full OpenCV contour/homography primitives.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Preserved minimal-mock `cv2` compatibility in `extract_timeline_from_file`**
- **Found during:** Task 2 (`uv run pytest -v tests/test_api.py`)
- **Issue:** Existing `test_cv_worker_cv2_branch_with_mock` injects a minimal `SimpleNamespace` stub for `cv2` lacking `getStructuringElement`, causing `AttributeError` before entering `try/finally`.
- **Fix:** Added a `has_full_cv2` capability guard that falls back to the lightweight `absdiff` scan (with `try/finally` `cap.release()`) for minimal mock modules while executing the full OpenCV foot-contact DLT pipeline for real `cv2`.
- **Files modified:** `src/api/cv_worker.py`
- **Verification:** `uv run pytest -v tests/test_api.py` (33/33 passed).
- **Committed in:** `4d5f277` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug / backward-compatibility fix)
**Impact on plan:** Ensures 100% compatibility with existing unit tests while running full OpenCV on real videos. No scope creep.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Server-side OpenCV low-angle projection and FastAPI `camera_angle` contract are complete and verified (`97 passed` in `uv run pytest -v`).
- Ready for Plan `19-02` (frontend Wi-Fi fix, `camera_angle` UI toggle, `PersistentMediaDockHost` Y-axis conversion) and Plan `19-04` (verification & QA).

## Self-Check: PASSED
- Verified files exist: `pyproject.toml`, `uv.lock`, `src/api/schemas.py`, `src/api/routes/video.py`, `src/api/main.py`, `src/api/cv_worker.py`, `tests/test_cv_worker.py`, `tests/test_api.py`.
- Verified commits exist: `cca5691`, `4d5f277`, `7eb4ba1`.
- Verified full suite: `uv run pytest -v` → `97 passed`.

---
*Phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle*
*Completed: 2026-12-08*
