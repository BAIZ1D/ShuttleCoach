---
phase: 17-persistent-collapsible-split-mini-player-media-dock
plan: 01
subsystem: ui
tags: [react, typescript, i18n, hooks, vitest, media-dock, video-analysis]

# Dependency graph
requires:
  - phase: 16-intuitive-shot-visualization-plain-language-ux
    provides: 4-language zero-jargon dictionary (EN/ID/MS/TH) and theme token system
provides:
  - 12 localized dock.* plain-language translation keys across EN, ID, MS, and TH
  - Ultra-lightweight React-only useMediaDockController hook enforcing single active dock mode and 2 dock states
  - Extracted useVideoAnalysis hook with .mp4/.mov <= 50 MB validation, 1 MB chunked upload, polling, offline sample auto-load, boundary-clamped stepper, and cancel-on-close semantics
affects:
  - 17-02 (LiveCameraDock & VideoAnalysisDock UI components)
  - 17-03 (PersistentMediaDockHost, App.tsx Row 2 integration, SettingsDrawer active badges)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zero-heavy-import main-shell controller hook (useMediaDockController imports only react)"
    - "Stable callback ref pattern in async polling hooks (onLoadTimelineEventRef, onAutoCollapseRef)"
    - "Unmount-only / explicit-close timer cancellation so dock minimization preserves in-flight uploads and polling"

key-files:
  created:
    - frontend/src/hooks/useMediaDockController.ts
    - frontend/src/hooks/useMediaDockController.test.ts
    - frontend/src/hooks/useVideoAnalysis.ts
    - frontend/src/hooks/useVideoAnalysis.test.ts
  modified:
    - frontend/src/i18n/translations.ts
    - frontend/src/i18n/translations.test.ts

key-decisions:
  - "Kept useMediaDockController strictly React-only (zero perception/video imports) to protect the <= 200 KB gzipped main-shell bundle budget."
  - "Aligned useVideoAnalysis with actual tier2Client.ts contracts (file_size_bytes, statusRes.events) and reused existing video.uploadFailed localized copy for unsupported/oversized file validation errors."
  - "Added pollResolveRef cleanup in useVideoAnalysis.cancelAndReset() so cancelled waitPollInterval() promises resolve immediately without dangling handles."

patterns-established:
  - "Dock launch preservation: openCamera() without options re-expands without incrementing cameraLaunch.id; openCamera({ mode, drillStroke }) increments cameraLaunch.id to apply drill overrides."
  - "Auto-load Shot 1 + auto-collapse on sample load and video polling completion; stepPrev/stepNext clamp within [0, timeline.length - 1] without re-triggering auto-collapse."

requirements-completed: [DOCK-01, DOCK-03]

# Metrics
duration: 3 min
completed: 2026-12-08
---

# Phase 17 Plan 01: Dock Foundation Hooks & Localized Dictionary Summary

**12 plain-language `dock.*` i18n keys across EN/ID/MS/TH, React-only `useMediaDockController` single-mode state machine, and extracted `useVideoAnalysis` upload/polling/rally-stepper hook with 18 passing Vitest unit tests**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-08T00:51:14Z
- **Completed:** 2026-12-08T00:54:41Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments
- Added all 12 `dock.*` plain-language translation keys across `EN`, `ID`, `MS`, and `TH` with 100% key parity, clean parameter interpolation, and zero forbidden jargon.
- Implemented `useMediaDockController` importing strictly from `'react'` to enforce single active dock mode (`'none' | 'camera' | 'video'`), 2 dock states (`'expanded' | 'minimized'`), session-preserving re-expand, and Drill Mode launch counter increments.
- Extracted `useVideoAnalysis` from `VideoAnalysisModal.tsx` with strict `.mp4`/`.mov` + `<= 50 MB` pre-network validation, 1 MB sequential chunk upload/finalize/poll loop, auto-load Shot 1 + `onAutoCollapse`, boundary-clamped `stepPrev`/`stepNext`, and cancel-only-on-close/unmount semantics.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add 12 plain-language dock.* keys across EN, ID, MS, and TH** - `6e072bd` (feat)
2. **Task 2: Create lightweight useMediaDockController hook and unit tests** - `7efe8a5` (feat)
3. **Task 3: Extract useVideoAnalysis hook and unit tests** - `33b0503` (feat)

## Files Created/Modified
- `frontend/src/i18n/translations.ts` - Added 12 `dock.*` keys across `EN_MESSAGES`, `ID_MESSAGES`, `MS_MESSAGES`, and `TH_MESSAGES`.
- `frontend/src/i18n/translations.test.ts` - Added targeted interpolation and zero-jargon test for `dock.*` keys across all 4 languages.
- `frontend/src/hooks/useMediaDockController.ts` - Pure-React dock controller managing `activeMode`, `dockState`, and `cameraLaunch`.
- `frontend/src/hooks/useMediaDockController.test.ts` - 5 unit tests covering initial state, re-expand preservation, Drill Mode launch increments, single-mode mutual exclusion, and close reset.
- `frontend/src/hooks/useVideoAnalysis.ts` - Extracted video validation, chunked upload/finalize/polling, sample timeline, and rally stepper hook.
- `frontend/src/hooks/useVideoAnalysis.test.ts` - 5 unit tests covering file validation, sample auto-load + collapse, stepper boundary clamping, 2-chunk upload + completion, and polling cancellation.

## Decisions Made
- Kept `useMediaDockController.ts` strictly free of non-React imports so `App.tsx`'s main shell remains well under the `200 KB` gzipped bundle limit.
- Matched `useVideoAnalysis.ts` to the real `tier2Client.ts` types (`file_size_bytes`, `chunk_size_bytes`, `statusRes.events`) and `VideoAnalysisModal.tsx`'s existing `video.uploadFailed` key rather than introducing undefined keys (`video.errorUnsupported` / `video.errorTooLarge`).
- Added `pollResolveRef` resolution inside `clearPendingPollTimer()` so `cancelAndReset()` immediately unwinds an awaiting `waitPollInterval()` promise cleanly.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Aligned `useVideoAnalysis` with actual `tier2Client.ts` & `translations.ts` contracts**
- **Found during:** Task 3 (Extract `useVideoAnalysis` hook and unit tests)
- **Issue:** Plan prose referenced `size_bytes`, `statusRes.timeline`, and non-existent translation keys `video.errorUnsupported` / `video.errorTooLarge`, whereas `tier2Client.ts` uses `file_size_bytes` and `statusRes.events` and `translations.ts` / `VideoAnalysisModal.tsx` use `video.uploadFailed`.
- **Fix:** Implemented `useVideoAnalysis.ts` against the real `tier2Client.ts` interfaces (`file_size_bytes`, `chunk_size_bytes`, `statusRes.events`) and localized validation errors via `t('video.uploadFailed', language)` matching `VideoAnalysisModal.tsx` and `17-UI-SPEC.md`.
- **Files modified:** `frontend/src/hooks/useVideoAnalysis.ts`
- **Verification:** `npm run typecheck` exited 0 and all 5 `useVideoAnalysis.test.ts` tests passed.
- **Committed in:** `33b0503` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 contract alignment bug)
**Impact on plan:** Necessary for TypeScript compilation and parity with `tier2Client.ts` and `translations.ts`. No scope creep.

## Issues Encountered
- Initial run of the polling cancellation unit test used `pollIntervalMs: 50`, which raced with `waitFor`'s 50 ms default poll interval and triggered a second `pollVideoSession` call before `cancelAndReset()` ran. Raising the test's `pollIntervalMs` to `500` made the cancellation assertion deterministic (18/18 tests passing).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Wave 1 foundation contracts (`dock.*` i18n keys, `useMediaDockController`, `useVideoAnalysis`) are complete, typechecked, and unit-tested.
- Ready for Plan 17-02 (`LiveCameraDock` and `VideoAnalysisDock` UI components).

## Self-Check: PASSED

- All 6 created/modified files verified present on disk.
- All 3 task commits (`6e072bd`, `7efe8a5`, `33b0503`) verified present in git history.
- Wave 1 verification (`npm run typecheck` + 18/18 Vitest tests across `translations.test.ts`, `useMediaDockController.test.ts`, `useVideoAnalysis.test.ts`) passed cleanly.

---
*Phase: 17-persistent-collapsible-split-mini-player-media-dock*
*Completed: 2026-12-08*
