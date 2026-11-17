---
phase: 12-server-side-video-clip-analysis
plan: 02
subsystem: ui
tags: [react, typescript, pwa, video-upload, chunked-upload, offline-fallback, lazy-loading]

# Dependency graph
requires:
  - phase: 12-01
    provides: Tier-2 FastAPI chunked upload, finalize, and session polling endpoints and schemas
provides:
  - Frontend chunked video upload, finalize, and polling client helpers (uploadVideoChunk, finalizeVideoUpload, pollVideoSession)
  - Offline SAMPLE_MATCH_TIMELINE (4 SEA singles rally events)
  - Lazy-loaded VideoAnalysisModal with <=50MB MP4/MOV validation, progress bar, offline fallback, and 1-tap Load onto Court
  - SettingsDrawer entry point and App.tsx Suspense integration hydrating useTacticalBoard
affects: [frontend-pwa, settings-drawer, tactical-board]

# Tech-stack added / patterns
tech-stack:
  added: []
  patterns:
    - "On-demand File.slice() chunking without loading full video into ArrayBuffer"
    - "React.lazy + Suspense modal code splitting to preserve <= 200 KB gzipped main shell"
    - "Offline-first non-blocking notice + built-in sample timeline fallback"

key-files:
  created:
    - frontend/src/components/VideoAnalysisModal.tsx
    - frontend/src/components/VideoAnalysisModal.test.tsx
  modified:
    - frontend/src/api/tier2Client.ts
    - frontend/src/api/tier2Client.test.ts
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
    - frontend/src/App.tsx

key-decisions:
  - "Slice File on demand per 1 MB chunk and poll with AbortSignal timeouts + unmount cleanup"
  - "Keep existing Test v2 Staging Handshake button in SettingsDrawer alongside new Upload & Analyze Clip (v2) button"
  - "Lazy-load VideoAnalysisModal via React.lazy in App.tsx (3.68 kB gzipped separate chunk, main shell 99,171 bytes gzipped)"

requirements-completed: [CV-03]

# Metrics
duration: 4min
completed: 2026-11-17
---

# Phase 12 Plan 02: Frontend Chunked Video Upload & Lazy VideoAnalysisModal Summary

**Chunked MP4/MOV upload client, lazy-loaded `VideoAnalysisModal` with offline sample match timeline fallback, and 1-tap `useTacticalBoard` court hydration within 99,171 B gzipped main shell**

## Performance

- **Duration:** 4 min
- **Completed:** 2026-11-17
- **Tasks:** 2
- **Files modified:** 7 (2 created, 5 modified)

## Accomplishments

- Extended `frontend/src/api/tier2Client.ts` with `VideoTimelineEvent`, `VideoChunkUploadResponse`, `VideoFinalizeResponse`, `VideoSessionStatusResponse`, `uploadVideoChunk`, `finalizeVideoUpload`, `pollVideoSession`, and `SAMPLE_MATCH_TIMELINE` (4 SEA singles rally events).
- Created `frontend/src/components/VideoAnalysisModal.tsx` with `<= 50 MB` and `.mp4`/`.mov` client-side validation, on-demand `File.slice()` chunked upload (`0–70%`), finalize (`75%`), polling (`75–100%`), non-blocking offline notice, `"Load Sample Match Timeline"`, and 1-tap `"Load onto Court"`.
- Wired `"Upload & Analyze Clip (v2)"` into `SettingsDrawer.tsx` and lazy-loaded `VideoAnalysisModal` in `App.tsx` via `React.lazy` + `Suspense`, hydrating `ball_round`, `incoming_core_type_code`, `player`, `opponent`, and `shuttle` positions on `useTacticalBoard`.

## Task Commits

1. **Task 1: Extend tier2Client with chunked upload, finalize, polling, and offline sample timeline** — `d0f424e` (`feat`)
2. **Task 2: Create lazy-loaded VideoAnalysisModal and wire into SettingsDrawer and App** — `680242b` (`feat`)

## Verification

- `cd frontend && npx tsc --noEmit` — passed with 0 errors.
- `cd frontend && npx vitest run` — 21 test files passed, 97 tests passed (including `tier2Client.test.ts`, `VideoAnalysisModal.test.tsx`, and `SettingsDrawer.test.tsx`).
- `cd frontend && npm run build` — succeeded; `VideoAnalysisModal` emitted as separate `10.15 kB` (`3.68 kB` gzipped) chunk; main shell (`index-*.js` + `index-*.css`) measured `99,171` bytes gzipped (`<= 204,800` bytes budget).

## Deviations from Plan

None - plan executed as written.

## Known Stubs

None.

## Threat Flags

None. All threat mitigations (`T-12-04` React JSX text rendering, `T-12-05` `<= 50 MB` + extension validation and on-demand `File.slice()`, `T-12-06` offline notice + sample timeline) are implemented.

## Self-Check: PASSED
