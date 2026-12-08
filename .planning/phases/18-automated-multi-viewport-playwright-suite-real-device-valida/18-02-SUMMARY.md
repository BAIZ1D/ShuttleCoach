---
phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
plan: 02
subsystem: testing
tags: [playwright, chromium, e2e, safe-area, layout-geometry, media-dock, localization, vitest]

# Dependency graph
requires:
  - phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
    provides: Playwright Chromium runner, Vitest e2e/** exclusion, overlay safe-area/44px fixes, and language-invariant data-testid hooks from Plan 18-01
provides:
  - Shared Playwright E2E helper modules for CDP safe-area emulation (safeArea.ts), mathematical layout geometry assertions (geometry.ts), and 8-surface navigation (navigation.ts)
  - Full Cartesian multi-viewport layout matrix spec (layout-matrix.spec.ts) verifying 4 viewports x 4 languages x 2 themes x 8 UI surfaces (256 state assertions) under dual safe-area profiles
  - Persistent media dock E2E spec (dock-persistence.spec.ts) proving strict <video> DOM node identity (===), active MediaStream track lifecycle, and Video Analysis Sample Rally stepper/court synchronization
  - 4-language x 8-surface zero-jargon guardrail spec (jargon-guardrail.spec.ts) sweeping 32 rendered surfaces against 12 banned engineering/internal patterns
affects:
  - 18-03 (Real-Device Grassroots QA Protocol builds on automated Playwright baseline)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "CDP Emulation.setSafeAreaInsetsOverride with header paddingTop verification and addStyleTag fallback for dual 0/0 Android and 47/34 notched iOS profiles"
    - "Single-page reuse per (viewport, theme) sweeping 4 languages x 8 surfaces inside test.step() blocks to run 256 Full Cartesian assertions cleanly on Apple Silicon M1 8GB RAM"
    - "Strict <video> DOM node identity (===) and MediaStream track readyState ('live' -> 'ended') verification via Chromium fake media stream flags"

key-files:
  created:
    - frontend/e2e/helpers/safeArea.ts
    - frontend/e2e/helpers/geometry.ts
    - frontend/e2e/helpers/navigation.ts
    - frontend/e2e/layout-matrix.spec.ts
    - frontend/e2e/dock-persistence.spec.ts
    - frontend/e2e/jargon-guardrail.spec.ts
  modified: []

key-decisions:
  - "Reused 1 Playwright page per (viewport, theme) pair (8 tests total for 256 Full Cartesian states) so ONNX WASM initializes 8 times instead of 256 times on M1 8GB RAM."
  - "Scoped scrollable panel geometry assertions to verify container safe-area clearance, horizontal containment, and top-of-scroll safe-area clearance while enforcing strict viewport + safe-area bounds on non-scrollable shell controls."

patterns-established:
  - "Every Playwright E2E spec reuses frontend/e2e/helpers/navigation.ts with language-invariant data-testid selectors so EN/ID/MS/TH switching is deterministic."
  - "Tiered touch-target geometry check enforces >= 32px on compact header playstyle pills (persona-pill-*) and >= 44px on all primary, dock, drawer, and modal controls."

requirements-completed:
  - QA-01
  - QA-02

# Metrics
duration: 11 min
completed: 2026-12-08
---

# Phase 18 Plan 02: Multi-Viewport Playwright E2E & Guardrail Suite Summary

**Full Cartesian 256-state multi-viewport layout geometry suite, Live Camera `<video>` DOM/stream identity & Video Analysis Sample Rally stepper E2E tests, and 4-language × 8-surface zero-jargon guardrail passing 11/11 on Chromium with 197/197 Vitest unit tests green**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-08T02:52:26Z
- **Completed:** 2026-12-08T03:04:02Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments
- Built 3 typed Playwright helper modules under `frontend/e2e/helpers/`: `safeArea.ts` (dual Android `0/0` and notched iOS `47/34` CDP `Emulation.setSafeAreaInsetsOverride` with `addStyleTag` fallback), `geometry.ts` (mathematical horizontal overflow, viewport/safe-area clipping, sibling bounding-box overlap, and tiered `44px`/`32px` touch-target assertions), and `navigation.ts` (reusable 4-language, 2-theme, 8-surface UI driver).
- Implemented `frontend/e2e/layout-matrix.spec.ts` covering all 4 viewports (`360×640`, `375×667`, `390×844`, `428×926`) × 2 themes (`green`, `dark`) × 4 languages (`EN`, `ID`, `MS`, `TH`) × 8 UI surfaces (`main`, `coaching-drawer`, `shot-selector`, `settings-drawer`, `calibration-modal`, `drill-plan-modal`, `live-camera-dock`, `video-analysis-dock`) — **256 Full Cartesian state assertions** passing cleanly with zero layout violations.
- Implemented `frontend/e2e/dock-persistence.spec.ts` proving strict `<video>` DOM node identity (`===`) and live `MediaStream` track state (`'live'` → `'ended'`) across Live Camera auto-minimize → expand → minimize → Stop transitions, and proving Video Analysis `"Try Sample Rally"` auto-collapse to `video-rally-stepper`, live court puck updates on `Next >` / `< Prev`, 4-shot timeline preservation on Expand, and court coordinate preservation on Close.
- Implemented `frontend/e2e/jargon-guardrail.spec.ts` sweeping all 4 languages × all 8 surfaces (32 rendered states) against all 12 word-boundary banned engineering/internal jargon patterns with zero matches.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create E2E helper modules for CDP safe-area emulation, tiered layout geometry math, and 8-surface navigation** - `cff6bdc` (test)
2. **Task 2: Create Full Cartesian multi-viewport layout matrix spec (QA-01)** - `1b308fd` (test)
3. **Task 3: Create Live Camera & Video Analysis dock persistence spec and 4-language zero-jargon guardrail spec (QA-02)** - `b628d41` (test)

## Files Created/Modified
- `frontend/e2e/helpers/safeArea.ts` - `VIEWPORT_PROFILES` (`360x640`, `375x667`, `390x844`, `428x926`), CDP `Emulation.setSafeAreaInsetsOverride`, and `verifyOrFallbackSafeArea` helper.
- `frontend/e2e/helpers/geometry.ts` - `assertLayoutGeometry` checking horizontal overflow, viewport/safe-area clipping (both fixed shell and scrollable panels), sibling overlap, and tiered `44px`/`32px` touch targets.
- `frontend/e2e/helpers/navigation.ts` - `waitForAppReady`, `openSettingsDrawer`, `closeSettingsDrawer`, `setLanguageAndTheme`, `openSurface`, and `closeSurface` for all 8 surfaces.
- `frontend/e2e/layout-matrix.spec.ts` - 8 Playwright tests (4 viewports × 2 themes) sweeping all 4 languages × 8 surfaces (256 Full Cartesian assertions).
- `frontend/e2e/dock-persistence.spec.ts` - Live Camera `<video>` DOM/stream identity E2E test and Video Analysis Sample Rally stepper persistence E2E test.
- `frontend/e2e/jargon-guardrail.spec.ts` - 4-language × 8-surface sweep asserting zero matches against all 12 banned jargon patterns.

## Decisions Made
- Reused 1 loaded PWA page per `(viewport, theme)` pair (`8` tests total for `256` states) with `test.setTimeout(90_000)` and `workers: 2` so the Full Cartesian matrix executes reliably in ~3.7 minutes on Apple Silicon M1 (8GB RAM) without OOM.
- Treated `aria-hidden="true"` containers as invisible in `geometry.ts` so the occluded collapsed `CoachingPeekBar` behind the expanded sheet is excluded from interactive overlap/clipping checks.

## Deviations from Plan

None - plan executed exactly as written. All 256 Full Cartesian states, dock persistence checks, and 32 jargon sweeps passed on the first run without requiring any additional component styling fixes beyond Plan 18-01.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Verification Results

- `cd frontend && npm run typecheck`: **PASS** — 0 TypeScript errors in `src/`.
- `cd frontend && npx tsc --noEmit ... e2e/**/*.ts`: **PASS** — 0 TypeScript errors across all 6 E2E helper and spec files.
- `cd frontend && npm run test:e2e:full`: **PASS** — Fresh production build (`110.55 KB gz` combined Entry JS + Entry CSS, `PersistentMediaDockHost` `13.70 KB gz [ISOLATED]`, `vision_bundle` `44.97 KB gz [ISOLATED]`) + **11/11 Playwright E2E tests passed** (`3.7m`, 0 failures, 0 failure artifacts):
  - `layout-matrix.spec.ts`: 8/8 passed (256 Full Cartesian viewport × theme × language × surface states)
  - `dock-persistence.spec.ts`: 2/2 passed (Live Camera `<video>` DOM/stream identity + Video Analysis Sample Rally stepper)
  - `jargon-guardrail.spec.ts`: 1/1 passed (32 language × surface zero-jargon sweeps)
- `cd frontend && npm test`: **PASS** — 33 test files passed, 197 tests passed (`e2e/**` cleanly excluded).

## Self-Check: PASSED

- Verified all 6 files (`frontend/e2e/helpers/{safeArea,geometry,navigation}.ts`, `frontend/e2e/{layout-matrix,dock-persistence,jargon-guardrail}.spec.ts`) exist on disk.
- Verified 3 atomic task commits (`cff6bdc`, `1b308fd`, `b628d41`) in git history.
- Verified `npm run test:e2e:full` (11/11 passed) and `npm test` (197/197 passed).

## Next Phase Readiness
- Automated `QA-01` and `QA-02` verification is complete and repeatable via `npm run test:e2e` / `npm run test:e2e:full`.
- Ready to finalize Phase 18 with Plan `18-03` (Real-Device Grassroots QA Protocol).

---
*Phase: 18-automated-multi-viewport-playwright-suite-real-device-valida*
*Completed: 2026-12-08*
