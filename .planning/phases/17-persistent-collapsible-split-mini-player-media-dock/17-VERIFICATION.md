---
phase: 17-persistent-collapsible-split-mini-player-media-dock
verified: 2026-12-08T01:11:00Z
status: human_needed
score: 16/16 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Live Camera real MediaStream persistence across expanded <-> minimized on mobile browser"
    expected: "Starting Live Camera auto-minimizes into the 56px mini-player strip with a live 64x44px video preview, pose/shuttle tracking keeps updating the tactical court below without flickering or re-prompting camera permissions, and tapping Expand/Minimize preserves the stream uninterrupted until Stop is tapped."
    why_human: "jsdom does not implement HTMLMediaElement.prototype.play or Canvas 2D getContext for real camera streams; DOM node Object.is identity and track lifecycle are unit-tested, but live WebRTC video rendering requires a real browser (also scheduled for Chromium fake-stream E2E in Phase 18)."
  - test: "360px mobile portrait layout & touch-target ergonomics of expanded splits and 56px mini-player / rally stepper"
    expected: "On a 360px-wide mobile viewport in both Green and Dark themes across EN/ID/MS/TH, the expanded LiveCameraDock (<=42dvh), expanded VideoAnalysisDock (<=45dvh), 56px LiveCamera mini-player, and 5-slot VideoAnalysis rally stepper (< Prev | Shot N/M · Stroke | Next > | Expand | Close) show zero horizontal overflow, legible truncation, and comfortable 48px touch targets above an interactive court."
    why_human: "CSS layout geometry, font truncation across Thai/Indonesian/Malay strings, and visual contrast/glare legibility cannot be verified in jsdom (automated multi-viewport Playwright checks are scheduled for Phase 18)."
  - test: "Calibration handoff visual flow while Live Camera is active"
    expected: "Tapping Court Line Setup from an active LiveCameraDock minimizes the dock into Row 2, opens CourtCalibrationModal cleanly above it, and saving calibration immediately updates court projection without interrupting the camera stream."
    why_human: "Requires visual confirmation of z-index layering and live homography projection shift in a real browser."
---

# Phase 17: Persistent Collapsible Split / Mini-Player Media Dock Verification Report

**Phase Goal:** Users can run Live Camera tracking or Video Analysis inside a collapsible top split/mini-player dock that stays alive when minimized and updates the tactical court underneath in real time while preserving the `<= 200 KB` gzipped main shell.
**Verified:** 2026-12-08T01:11:00Z
**Status:** `human_needed`
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

All 3 ROADMAP Success Criteria plus all PLAN frontmatter must-have truths (16 total) were independently verified against the actual codebase:

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | **ROADMAP SC-1:** Live Camera and Video Analysis state live in a lazy-mounted `PersistentMediaDockHost` controlled by `useMediaDockController`, keeping initial production main-shell bundle `<= 200 KB` gzipped. | ✓ VERIFIED | `frontend/src/App.tsx` lazy-imports `PersistentMediaDockHost` inside Row 2 `media-dock-slot` and uses `useMediaDockController()` (which imports only `'react'`). Independent `npm run build` emitted `dist/assets/index-WOfpyVx7.js` at **108.10 kB gzipped** (`<= 200 KB`), with `PersistentMediaDockHost-CC7TVBcT.js` (13.93 kB gzipped) and `vision_bundle-BcjcqejJ.js` (46.16 kB gzipped) in separate lazy chunks. |
| 2 | **ROADMAP SC-2:** Minimizing Live Camera collapses the top split into a compact mini-player dock while keeping a single persistent `<video playsInline muted>` node active so tracking, calibration, and live court updates continue uninterrupted until Stop. | ✓ VERIFIED | `LiveCameraDock.tsx` renders `<video data-testid="live-camera-video" playsInline muted>` exactly once at invariant child index 1 inside `live-camera-video-wrapper`. Verified by `Object.is` DOM identity and continuous `onRadarUpdate` tests in `LiveCameraDock.test.tsx` (8/8) and `PersistentMediaDockHost.test.tsx` (4/4). |
| 3 | **ROADMAP SC-3:** Loading a shot from Video Analysis collapses the dock into a compact `< Prev \| Shot N/M \| Next >` rally stepper bar that preserves the full extracted timeline and updates the tactical court live on every step without reopening a blocking modal. | ✓ VERIFIED | `useVideoAnalysis.ts` auto-loads Shot 1 and triggers `onAutoCollapse` (`onMinimize`) on sample load and polling completion; `VideoAnalysisDock.tsx` renders `video-rally-stepper` with `stepper-prev`, `stepper-label`, `stepper-next`, `dock-expand`, and `dock-close`. Verified in `VideoAnalysisDock.test.tsx` (7/7) and `App.test.tsx`. |
| 4 | All 12 `dock.*` plain-language translation keys exist with 100% parity and zero forbidden jargon across EN, ID, MS, and TH (D-13). | ✓ VERIFIED | `rg -c "'dock\." frontend/src/i18n/translations.ts` returned `48` (12 keys × 4 languages). `src/i18n/translations.test.ts` (8/8 tests) passed. |
| 5 | `useMediaDockController` enforces single active dock mode (`'none' \| 'camera' \| 'video'`) and 2 dock states (`'expanded' \| 'minimized'`) with zero heavy imports (DOCK-01, D-09, D-16). | ✓ VERIFIED | `frontend/src/hooks/useMediaDockController.ts` line 1 imports solely `{ useCallback, useState } from 'react'`. All 5 unit tests in `useMediaDockController.test.ts` passed. |
| 6 | Calling `openCamera()` without options re-expands without incrementing `cameraLaunch.id`; calling `openCamera({ mode: 'drill', drillStroke })` increments `cameraLaunch.id` (D-11, D-14). | ✓ VERIFIED | Verified in `useMediaDockController.ts:25-35` and `useMediaDockController.test.ts`. |
| 7 | `useVideoAnalysis` validates `.mp4`/`.mov` and `<= 50 MB` before network calls, auto-loads Shot 1 + `onAutoCollapse`, clamps `stepPrev`/`stepNext`, and cancels only on `cancelAndReset()` or unmount (DOCK-03, D-06–D-08). | ✓ VERIFIED | Verified in `useVideoAnalysis.ts:85-94, 132-138, 151-191, 291-377` and `useVideoAnalysis.test.ts` (5/5 tests passed). |
| 8 | `LiveCameraDock` renders as a non-blocking `<section role="region">` with `max-h-[42dvh]` top split and one-shot auto-minimize into `media-dock-mini-player` on start (D-01, D-12, D-16). | ✓ VERIFIED | Verified in `LiveCameraDock.tsx:222-233, 268-276` and `LiveCameraDock.test.tsx`. Zero `role="dialog"` or `fixed inset-0`. |
| 9 | Minimizing `LiveCameraDock` keeps tracking/demo alive; `dock-stop` stops stream/demo and dismisses dock; `dock-close` dismisses idle dock (D-03). | ✓ VERIFIED | Verified in `LiveCameraDock.tsx:245-253, 330-350, 429-437, 617-625` and `LiveCameraDock.test.tsx`. |
| 10 | In Drill Mode (1 Player), minimized mini-player displays `t('dock.drillFeedSummary')`, expanded `<select>` uses `text-base` (16px), and `launchRequest.id` preselects Drill Mode + stroke without auto-starting camera (D-04, D-11). | ✓ VERIFIED | Verified in `LiveCameraDock.tsx:197-219, 258-265, 503-515` and `LiveCameraDock.test.tsx`. |
| 11 | `LiveCameraDock` receives reactive `homography` prop and tapping Court Line Setup calls `onOpenCalibration()` without calling `stop()` (D-10). | ✓ VERIFIED | Verified in `LiveCameraDock.tsx:191-194, 447-462` and `App.tsx:46-49, 114, 124-129, 289-291`. Tested in `LiveCameraDock.test.tsx` and `PersistentMediaDockHost.test.tsx`. |
| 12 | `VideoAnalysisDock` renders non-blocking `<section role="region">` with `max-h-[45dvh]` split, keeps upload/poll alive as compact progress strip when minimized, and cancels on Close while leaving last court shot intact (D-05–D-08). | ✓ VERIFIED | Verified in `VideoAnalysisDock.tsx:57-169` and `VideoAnalysisDock.test.tsx` (7/7 tests passed, including XSS payload filename safety). |
| 13 | Both dock components use `getChromeTokens(theme)` across Green and Dark themes with zero legacy `#FACC15` classes and 4-language plain-language copy (D-13). | ✓ VERIFIED | `rg -n "#FACC15" LiveCameraDock.tsx VideoAnalysisDock.tsx PersistentMediaDockHost.tsx` returned zero matches; both components import and apply `getChromeTokens(theme)`. |
| 14 | Switching `activeMode` between `'camera'` and `'video'` in `PersistentMediaDockHost` cleanly unmounts the previous dock and stops active tracks/timers (D-09). | ✓ VERIFIED | Conditional child rendering in `PersistentMediaDockHost.tsx:72-101` unmounts prior dock; verified by `track.stop()` assertion in `PersistentMediaDockHost.test.tsx`. |
| 15 | `SettingsDrawer` displays localized `Running` active-session badges (`camera-dock-active-badge` / `video-dock-active-badge`), re-expands active docks without resetting, and `DrillPlanModal` launches expanded Drill Mode with stroke preselected (D-11, D-14). | ✓ VERIFIED | Verified in `SettingsDrawer.tsx:473-480, 548-555`, `App.tsx:244, 259-266, 304-310`, and `SettingsDrawer.test.tsx` (9/9 tests passed). |
| 16 | Tactical court (Row 3) and Reset Rally / Change Shot (Row 4) remain 100% interactive while dock is open/minimized, and legacy `LiveCameraModal.*` and `VideoAnalysisModal.*` files are retired (D-12, D-16). | ✓ VERIFIED | `LiveCameraModal.*` and `VideoAnalysisModal.*` deleted from disk; zero code imports remain in `frontend/src`. Verified in `App.tsx:89-204` and `App.test.tsx`. |

**Score:** 16/16 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `frontend/src/i18n/translations.ts` | 12 localized `dock.*` keys across EN/ID/MS/TH | ✓ VERIFIED | 48 `dock.*` entries (12 × 4 languages); `translations.test.ts` passes (8/8). |
| `frontend/src/hooks/useMediaDockController.ts` | Ultra-lightweight React-only dock controller hook | ✓ VERIFIED | 65 lines, imports only `'react'`, exports `useMediaDockController`, `MediaDockMode`, `MediaDockState`, `CameraLaunchRequest`, `OpenCameraOptions`; wired in `App.tsx`. |
| `frontend/src/hooks/useMediaDockController.test.ts` | Unit tests (>= 45 lines) | ✓ VERIFIED | Exists, substantive, 5/5 tests pass. |
| `frontend/src/hooks/useVideoAnalysis.ts` | Video validation, chunked upload, polling, sample timeline, stepper hook | ✓ VERIFIED | 401 lines, exports `useVideoAnalysis`, `VideoAnalysisPhase`, `UseVideoAnalysisOptions`; wired in `VideoAnalysisDock.tsx`. |
| `frontend/src/hooks/useVideoAnalysis.test.ts` | Unit tests (>= 70 lines) | ✓ VERIFIED | Exists, substantive, 5/5 tests pass. |
| `frontend/src/components/LiveCameraDock.tsx` | Collapsible Live Camera split & 56px mini-player (>= 180 lines) | ✓ VERIFIED | 641 lines, exports `LiveCameraDock`, `LiveCameraDockProps`; wired in `PersistentMediaDockHost.tsx`. |
| `frontend/src/components/LiveCameraDock.test.tsx` | Unit tests (>= 120 lines) | ✓ VERIFIED | Exists, substantive, 8/8 tests pass. |
| `frontend/src/components/VideoAnalysisDock.tsx` | Collapsible Video Analysis split & 56px rally stepper (>= 150 lines) | ✓ VERIFIED | 394 lines, exports `VideoAnalysisDock`, `VideoAnalysisDockProps`; wired in `PersistentMediaDockHost.tsx`. |
| `frontend/src/components/VideoAnalysisDock.test.tsx` | Unit tests (>= 120 lines) | ✓ VERIFIED | Exists, substantive, 7/7 tests pass. |
| `frontend/src/components/PersistentMediaDockHost.tsx` | Lazy Row 2 host dispatching camera/video docks (>= 60 lines) | ✓ VERIFIED | 104 lines, exports `PersistentMediaDockHost`, `PersistentMediaDockHostProps`; lazy-loaded in `App.tsx`. |
| `frontend/src/components/PersistentMediaDockHost.test.tsx` | Persistence & cleanup tests (>= 90 lines) | ✓ VERIFIED | Exists, substantive, 4/4 tests pass. |
| `frontend/src/components/SettingsDrawer.tsx` | Active-session `Running` badges | ✓ VERIFIED | Renders `camera-dock-active-badge` and `video-dock-active-badge` with `t('dock.activeBadge', language)`; wired in `App.tsx`. |
| `frontend/src/App.tsx` | Row 2 lazy `PersistentMediaDockHost`, `useMediaDockController`, 48px Suspense strip, reactive `homography` | ✓ VERIFIED | 316 lines, all hooks/props wired, legacy modal imports/JSX removed. |
| Legacy `LiveCameraModal.*` & `VideoAnalysisModal.*` | Retired / deleted | ✓ VERIFIED | Confirmed absent on disk and zero code references remain in `frontend/src`. |

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `frontend/src/hooks/useVideoAnalysis.ts` | `frontend/src/api/tier2Client.ts` | Upload/poll/sample client imports | ✓ WIRED | Imports and invokes `requestVideoUploadSession`, `uploadVideoChunk`, `finalizeVideoUpload`, `pollVideoSession`, `SAMPLE_MATCH_TIMELINE`, `canAttemptNetwork`, `MAX_VIDEO_SIZE_BYTES`. |
| `frontend/src/hooks/useVideoAnalysis.ts` | `frontend/src/i18n/translations.ts` | Localized status & error copy | ✓ WIRED | Imports `t` from `'../i18n/translations'`. |
| `frontend/src/components/LiveCameraDock.tsx` | `frontend/src/hooks/useLivePerception.ts` | `useLivePerception({ homography, onRadarUpdate })` | ✓ WIRED | Connected at `LiveCameraDock.tsx:191-194`. |
| `frontend/src/components/VideoAnalysisDock.tsx` | `frontend/src/hooks/useVideoAnalysis.ts` | `useVideoAnalysis({ onLoadTimelineEvent, onAutoCollapse: onMinimize, pollIntervalMs, language })` | ✓ WIRED | Connected at `VideoAnalysisDock.tsx:50-55`. |
| `LiveCameraDock.tsx` & `VideoAnalysisDock.tsx` | `frontend/src/utils/themeTokens.ts` | `getChromeTokens(theme)` | ✓ WIRED | Connected in both components; zero `#FACC15`. |
| `frontend/src/App.tsx` | `frontend/src/hooks/useMediaDockController.ts` | `const dock = useMediaDockController()` | ✓ WIRED | Connected at `App.tsx:43` and passed to Row 2 host, `SettingsDrawer`, `CourtCalibrationModal`, and `DrillPlanModal`. |
| `frontend/src/App.tsx` | `frontend/src/components/PersistentMediaDockHost.tsx` | `React.lazy` inside Row 2 `media-dock-slot` | ✓ WIRED | Lazy import at `App.tsx:27-31`, mounted behind `media-dock-loading` `Suspense` at `App.tsx:93-133`. |
| `frontend/src/App.tsx` | `frontend/src/components/CourtCalibrationModal.tsx` | `onCalibrated` refreshes reactive `homography` | ✓ WIRED | `setHomography(loadStoredHomography()?.matrix ?? null)` at `App.tsx:289-291`. |
| `frontend/src/components/PersistentMediaDockHost.tsx` | `LiveCameraDock` & `VideoAnalysisDock` | Conditional render on `activeMode` | ✓ WIRED | Dispatched at `PersistentMediaDockHost.tsx:72-101` with `VideoTimelineEvent → LiveRadarUpdate` adapter. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `LiveCameraDock.tsx` | `cameraStatus`, `hitCount`, `lastDetectedStroke`, `playerPos`, `opponentPos` | `useLivePerception({ homography, onRadarUpdate })` | Yes (live MediaPipe/demo state + reactive `homography` prop from `App.tsx`) | ✓ FLOWING |
| `VideoAnalysisDock.tsx` | `timeline`, `activeIndex`, `activeEvent`, `progressPct`, `phase` | `useVideoAnalysis` → `tier2Client` / `SAMPLE_MATCH_TIMELINE` | Yes (real chunked upload/polling API + built-in sample timeline) | ✓ FLOWING |
| `PersistentMediaDockHost.tsx` | `onRadarUpdate` | `board.applyRadarUpdate` in `App.tsx` | Yes (updates tactical board coordinates & triggers ONNX recommendation) | ✓ FLOWING |
| `SettingsDrawer.tsx` | `activeDockMode` | `dock.activeMode` in `App.tsx` | Yes (reflects live dock mode state) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| TypeScript strict compilation | `cd frontend && npm run typecheck` | `tsc --noEmit` exited 0 (0 errors) | ✓ PASS |
| Full Vitest unit & integration suite | `cd frontend && npm run test -- --run` | 33/33 test files passed, 197/197 tests passed | ✓ PASS |
| Production build & bundle budget (`<= 200 KB` gzipped) | `cd frontend && npm run build` | `index-WOfpyVx7.js` = **108.10 kB** gzipped; `PersistentMediaDockHost-CC7TVBcT.js` = **13.93 kB** gzipped; `vision_bundle-BcjcqejJ.js` = **46.16 kB** gzipped | ✓ PASS |
| Legacy modal removal & forbidden pattern scan | `rg` across `frontend/src` | 0 legacy modal files/imports; 0 `#FACC15`, `role="dialog"`, `fixed inset-0`, `dangerouslySetInnerHTML`, or debt markers in dock files | ✓ PASS |

### Probe Execution

No phase-declared `probe-*.sh` scripts apply to Phase 17.

### Requirements Coverage

Cross-referenced PLAN frontmatter (`17-01`: `DOCK-01, DOCK-03`; `17-02`: `DOCK-02, DOCK-03`; `17-03`: `DOCK-01, DOCK-02, DOCK-03`) against `.planning/REQUIREMENTS.md` (Phase 17 rows: `DOCK-01`, `DOCK-02`, `DOCK-03`). **Zero orphaned requirements.**

| Requirement | Source Plan(s) | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| `DOCK-01` | 17-01, 17-03 | Lift Live Camera (`useLivePerception`) and Video Analysis (`useVideoAnalysis`) state into a lazy-mounted `PersistentMediaDockHost` controlled by a lightweight `useMediaDockController` (`<= 200 KB` gzipped main shell preserved) | ✓ SATISFIED | `useMediaDockController.ts` (React-only), lazy `PersistentMediaDockHost.tsx` in `App.tsx` Row 2, `index-*.js` = `108.10 kB` gzipped (`<= 200 KB`). |
| `DOCK-02` | 17-02, 17-03 | Run Live Camera in a collapsible top split / mini-player dock keeping a single persistent `<video playsInline muted>` node so minimizing keeps tracking and updating the live tactical court underneath without dropping the stream or calibration | ✓ SATISFIED | `LiveCameraDock.tsx` invariant `<video>` slot (`Object.is` verified), one-shot auto-minimize, reactive `homography` hot-apply without `stop()`, 8/8 unit tests + 4/4 host tests passing. |
| `DOCK-03` | 17-01, 17-02, 17-03 | Run Video Analysis in the collapsible dock so tapping a shot or `"Load onto Court"` collapses into a compact `< Prev \| Shot N/M \| Next >` rally stepper bar that preserves the full extracted timeline and updates the court live | ✓ SATISFIED | `useVideoAnalysis.ts` + `VideoAnalysisDock.tsx` auto-load Shot 1 & auto-collapse, 5-slot `video-rally-stepper`, live minimized progress strip, 5/5 hook tests + 7/7 dock tests + `App.test.tsx` integration test passing. |

### Anti-Patterns Found

None. Zero `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers, zero `#FACC15` classes, zero `role="dialog"` / `fixed inset-0` in dock components, and zero `dangerouslySetInnerHTML` occurrences across all Phase 17 files.

Note: `frontend/src/i18n/translations.ts` retains benign section divider comments (`// LiveCameraModal` and `// VideoAnalysisModal`) above the `camera.*` and `video.*` key groups — informational only, zero runtime impact.

### Human Verification Required

Automated TypeScript, Vitest (197/197), static audits, and production bundle checks (`108.10 kB` gzipped) all passed with zero code gaps. The following 3 live-browser / visual checks require human confirmation (and will also be covered by Phase 18's Playwright multi-viewport + fake-stream E2E suite):

### 1. Live Camera real MediaStream persistence across expanded ↔ minimized

**Test:** Open the app in a real mobile/desktop browser, start Live Camera from Settings → Live Camera Coach, observe auto-minimize into the 56px mini-player strip, tap Expand and Minimize repeatedly, then tap Stop.
**Expected:** Live video preview continues smoothly in the 64×44px thumbnail without flickering or re-prompting camera permissions, court radar updates continue underneath while minimized, and tapping Stop turns off the camera indicator light cleanly.
**Why human:** jsdom does not implement `HTMLMediaElement.prototype.play` or Canvas 2D `getContext` for real WebRTC streams.

### 2. 360px portrait layout & 4-language truncation ergonomics

**Test:** Inspect the expanded `LiveCameraDock`, expanded `VideoAnalysisDock`, 56px Live Camera mini-player, and 5-slot Video Analysis rally stepper at `360×640` viewport in both Green and Dark themes across `EN`, `ID`, `MS`, and `TH`.
**Expected:** Zero horizontal overflow, legible text truncation, comfortable 48px touch targets, and fully interactive tactical court + action strip underneath.
**Why human:** Actual CSS layout geometry, font metrics across Thai/Indonesian/Malay copy, and contrast legibility cannot be verified in jsdom.

### 3. Calibration handoff visual flow while Live Camera is active

**Test:** While Live Camera is running, open Court Line Setup, complete calibration, and save.
**Expected:** Live Camera dock minimizes cleanly in Row 2 while `CourtCalibrationModal` layers above it, and saving calibration immediately updates court projection without stopping the camera stream.
**Why human:** Requires visual confirmation of modal layering and live homography projection update in a real browser.

### Gaps Summary

No code or architectural gaps found. All 16/16 must-have truths, 3/3 requirements (`DOCK-01`, `DOCK-02`, `DOCK-03`), 197/197 Vitest tests, `tsc --noEmit`, and the `<= 200 KB` gzipped main-shell bundle budget (`108.10 kB` gzipped) passed independent verification. Overall status is `human_needed` strictly due to the 3 live-browser/visual checks above.

---

_Verified: 2026-12-08T01:11:00Z_
_Verifier: the agent (gsd-verifier)_
