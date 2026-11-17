# Phase 12: Server-Side Video Clip Analysis - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Complete the Tier-2 FastAPI server-side video clip upload and analysis pipeline (`PUT .../chunks/{idx}`, `POST .../finalize`, `GET .../sessions/{id}`), stream frames in bounded memory via a disk-backed CV worker, and add a lazy-loaded frontend `VideoAnalysisModal` supporting clip upload, status polling, and 1-tap loading of extracted rally shots onto the 2D tactical court board.

</domain>

<decisions>
## Implementation Decisions

- **D-01 (Disk-Backed Chunked Upload Endpoints):** Extend `src/api/routes/video.py` with `PUT /api/v1/video/upload-session/{session_id}/chunks/{chunk_idx}`, `POST /api/v1/video/upload-session/{session_id}/finalize`, and `GET /api/v1/video/sessions/{session_id}` using strict UUID `session_id` validation, `<= 50 MB` (`52,428,800` bytes) total size enforcement, and safe `tempfile` staging directories.
- **D-02 (Bounded-Memory Streaming CV Worker):** Implement `src/api/cv_worker.py` passing the assembled disk file path string (never `UploadFile`) to `BackgroundTasks`, streaming frames via `cv2.VideoCapture` when `cv2` is installed (with a deterministic pure-Python fallback frame/MP4 analyzer when `cv2` is absent) to emit `TacticalQuery`-compatible rally timeline events, and unlinking temp files in `try/finally`.
- **D-03 (Lazy `VideoAnalysisModal` & 1-Tap Load onto Court):** Add chunked upload + polling helpers in `frontend/src/api/tier2Client.ts` and a lazy-loaded `VideoAnalysisModal.tsx` launched from `SettingsDrawer.tsx`, allowing coaches to inspect extracted rally shots and tap **"Load onto Court"** to hydrate `useTacticalBoard`.
- **D-04 (Offline Graceful Fallback):** When the Tier-2 backend is offline/unconfigured, display a non-blocking offline notice plus a **"Load Sample Match Timeline"** button so coaches can test timeline-to-court loading offline.

</decisions>
