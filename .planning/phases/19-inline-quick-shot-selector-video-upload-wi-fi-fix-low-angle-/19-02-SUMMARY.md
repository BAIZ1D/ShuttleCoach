---
phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle
plan: 02
subsystem: ui
tags: [vite, pwa, workbox, react, typescript, vitest, video-upload, homography, i18n]

# Dependency graph
requires:
  - phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle
    provides: 10 Phase 19 4-language translation keys (19-01) and FastAPI camera_angle + loopback CORS contract (19-03)
provides:
  - Vite dev/preview /api proxy to http://127.0.0.1:8000 with Workbox navigateFallbackDenylist and NetworkOnly exclusion for /api/*
  - Same-origin /api/v1/... fallback online when VITE_API_BASE_URL is unset, preserving explicit baseUrl='' test opt-out
  - Structured VideoFailureReason taxonomy (offline, server_unreachable, invalid_file, processing_failed) mapped to 4-language plain-language alerts
  - Reactive online/offline detection, Camera Angle segmented toggle (Court Level / High Angle), and stored 4-point calibration forwarding in VideoAnalysisDock & useVideoAnalysis
  - Top-down VideoTimelineEvent Y -> bottom-up TacticalBoard Y conversion (COURT.lengthM - yM) in PersistentMediaDockHost
affects: [19-04, video-analysis-dock, tactical-board]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Same-origin /api proxy in Vite server + preview with Workbox NetworkOnly & navigateFallbackDenylist"
    - "Module-level structured VideoFailureReason tracker preserving nullable Promise signatures for test compatibility"
    - "Reactive navigator.onLine subscription via window online/offline listeners"
    - "Top-down [0..13.4] video Y to bottom-up [0..13.4] tactical board Y conversion via COURT.lengthM - yM"

key-files:
  created: []
  modified:
    - frontend/vite.config.ts
    - frontend/src/api/tier2Client.ts
    - frontend/src/api/tier2Client.test.ts
    - frontend/src/hooks/useVideoAnalysis.ts
    - frontend/src/hooks/useVideoAnalysis.test.ts
    - frontend/src/components/VideoAnalysisDock.tsx
    - frontend/src/components/VideoAnalysisDock.test.tsx
    - frontend/src/components/PersistentMediaDockHost.tsx
    - frontend/src/components/PersistentMediaDockHost.test.tsx

key-decisions:
  - "Preserved explicit empty-string baseUrl='' disable semantics in isTier2Configured/canAttemptNetwork while treating undefined baseUrl (unset VITE_API_BASE_URL) as same-origin /api fallback."
  - "Exposed module-level getLastVideoFailureReason() alongside unchanged nullable Promise return types so existing vi.spyOn unit tests continue working while UI alerts show exact 4-language failure diagnostics."
  - "Converted VideoTimelineEvent Y coordinates at the PersistentMediaDockHost boundary (COURT.lengthM - yM) so backend top-down meters map cleanly into bottom-up TacticalBoard near/far half-courts without net clamping."

patterns-established:
  - "Zero-config local/LAN video upload via same-origin /api proxy + Workbox NetworkOnly exclusion."
  - "Structured 4-state plain-language video error mapping (offline, server_unreachable, invalid_file, processing_failed) with Try Offline Sample Rally fallback."

requirements-completed: [CV-19-01, CV-19-02]

# Metrics
duration: 4 min
completed: 2026-12-08
---

# Phase 19 Plan 02: Video Upload Wi-Fi Fix, Camera Angle Toggle & Court Y-Axis Alignment Summary

**Configured same-origin Vite `/api` proxying with Workbox exclusion, structured 4-language video error diagnostics, `Camera Angle` toggle with stored 4-point calibration forwarding, and top-down-to-bottom-up court Y-axis conversion.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-08T06:46:51Z
- **Completed:** 2026-12-08T06:50:57Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments
- Configured `frontend/vite.config.ts` to proxy `/api` to `http://127.0.0.1:8000` (overridable via `VITE_PROXY_TARGET`) in both `server` and `preview`, and excluded `/api/*` from Workbox via `navigateFallbackDenylist: [/^\/api\//]` and `NetworkOnly` runtime caching (`T-19-03`).
- Upgraded `frontend/src/api/tier2Client.ts` with `isDeviceOffline()`, online same-origin `/api/v1/...` fallback when `VITE_API_BASE_URL` is unset, `VideoCameraAngle` (`'court_level' | 'high_angle'`), `VideoFailureReason` + `getLastVideoFailureReason()` (`T-19-04`), and `5000ms`/`15000ms` bounded `AbortSignal.timeout` guards (`T-19-05`).
- Updated `frontend/src/hooks/useVideoAnalysis.ts` and `frontend/src/components/VideoAnalysisDock.tsx` with reactive `online`/`offline` listeners, `Camera Angle` segmented toggle (`Court Level` default vs. `High Angle`), saved 4-point calibration forwarding (`loadStoredHomography()?.corners`), and localized `video-error-alert` copy.
- Fixed top-down-to-bottom-up Y-axis inversion in `frontend/src/components/PersistentMediaDockHost.tsx` (`COURT.lengthM - yM`) so loaded video shots place `Me` and `Opp` across full front/mid/back court depth instead of clamping near the net.
- Verified `npm run typecheck` and all 4 Vitest suites (`29 passed (29)` across `tier2Client.test.ts`, `useVideoAnalysis.test.ts`, `VideoAnalysisDock.test.tsx`, and `PersistentMediaDockHost.test.tsx`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Configure Vite /api proxy & Workbox exclusion and upgrade tier2Client.ts** - `a187f62` (feat)
2. **Task 2: Update useVideoAnalysis and VideoAnalysisDock for reactive offline detection, structured 4-language errors, Camera Angle toggle, and calibration forwarding** - `945fb5d` (feat)
3. **Task 3: Fix top-down video Y to bottom-up tactical board Y conversion in PersistentMediaDockHost** - `c680de0` (fix)

## Files Created/Modified
- `frontend/vite.config.ts` - Added `/api` proxy for `server` and `preview` plus Workbox `navigateFallbackDenylist` and `NetworkOnly` rule.
- `frontend/src/api/tier2Client.ts` - Added `isDeviceOffline`, same-origin fallback in `isTier2Configured`/`canAttemptNetwork`, `VideoCameraAngle`, `VideoFailureReason`, `getLastVideoFailureReason`, and updated timeouts.
- `frontend/src/api/tier2Client.test.ts` - Added tests for same-origin `/api/v1/...` fallback, `camera_angle` payload, and all 4 failure classifications.
- `frontend/src/hooks/useVideoAnalysis.ts` - Added reactive `online`/`offline` listener, `cameraAngle` state, `loadStoredHomography()` calibration forwarding, and 4-language `mapFailureToMessage`.
- `frontend/src/hooks/useVideoAnalysis.test.ts` - Added tests for `cameraAngle` default/update, stored calibration forwarding, `server_unreachable` error mapping, and reactive `online`/`offline` events.
- `frontend/src/components/VideoAnalysisDock.tsx` - Added `video-camera-angle-toggle` (`Court Level` / `High Angle`, `min-h-[44px]`) and `data-testid="video-error-alert"`.
- `frontend/src/components/VideoAnalysisDock.test.tsx` - Added tests for online behavior (no false offline notice), `Camera Angle` toggle, `server_unreachable` alert, and true offline disable state.
- `frontend/src/components/PersistentMediaDockHost.tsx` - Converted top-down `VideoTimelineEvent` Y to bottom-up board Y (`COURT.lengthM - yM`).
- `frontend/src/components/PersistentMediaDockHost.test.tsx` - Verified full-depth bottom-up board coordinates for `SAMPLE_MATCH_TIMELINE[0]` and `[1]`.

## Decisions Made
- Preserved explicit `baseUrl = ''` disable behavior in `tier2Client.ts` so existing offline/unit tests continue to block network calls deterministically, while `baseUrl = undefined` with unset `VITE_API_BASE_URL` routes to same-origin `/api/v1/...`.
- Tracked `VideoFailureReason` via `getLastVideoFailureReason()` without changing nullable Promise return types, maintaining 100% compatibility with existing `vi.spyOn` tests.
- Applied the `COURT.lengthM - yM` flip in `PersistentMediaDockHost` so `VideoTimelineEvent` remains canonical top-down BWF meters while `TacticalBoard` receives bottom-up meters.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Video upload same-origin proxy, structured 4-language errors, `Camera Angle` toggle, calibration forwarding, and full-depth court Y-axis mapping are complete and verified.
- Ready for Plan `19-04` (Playwright geometry/navigation helpers, E2E verification, and final QA).

## Self-Check: PASSED
- Modified files verified on disk (9 files).
- Task commits verified in git history: `a187f62`, `945fb5d`, `c680de0`.
- Automated verification passed: `tsc --noEmit` and `vitest run` (`4 passed`, `29 passed`).

---
*Phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle*
*Completed: 2026-12-08*
