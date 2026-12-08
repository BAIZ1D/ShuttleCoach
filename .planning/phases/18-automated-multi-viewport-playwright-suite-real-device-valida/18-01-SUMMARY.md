---
phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
plan: 01
subsystem: testing
tags: [playwright, chromium, vitest, bundle-budget, safe-area, touch-targets, pwa]

# Dependency graph
requires:
  - phase: 17-persistent-collapsible-split-mini-player-media-dock
    provides: PersistentMediaDockHost lazy chunk, LiveCameraDock, VideoAnalysisDock, and 4-row 100dvh mobile shell
provides:
  - Chromium-only Playwright test runner configured against built frontend/dist/ via vite preview with fake media stream flags
  - Vitest test.exclude isolating e2e/** so all 197 unit tests remain green
  - Safe-area inset padding fixes for SettingsDrawer, CourtCalibrationModal, and DrillPlanModal
  - 44px minimum touch-target upgrade for LiveCameraDock secondary buttons plus language-invariant data-testid selectors across overlays
  - Advisory postbuild bundle-budget and lazy-chunk isolation script (check-bundle-budget.mjs) with optional --strict flag and zero-dependency preview:lan script
affects:
  - 18-02 (Playwright multi-viewport layout, dock persistence, and jargon E2E specs)
  - 18-03 (Real-Device Grassroots QA Protocol using preview:lan)

# Tech tracking
tech-stack:
  added:
    - "@playwright/test@1.65.2 (devDependency, Chromium binary only)"
  patterns:
    - "Chromium-only Playwright config with fake camera flags, workers: 2, and failure-only trace/screenshot artifacts"
    - "Safe-area-aware fixed overlays using pt-[max(...,env(safe-area-inset-top))] and pb-[max(...,env(safe-area-inset-bottom))]"
    - "Language-invariant data-testid selectors for EN/ID/MS/TH E2E navigation"
    - "Advisory postbuild gzipped Entry JS + Entry CSS budget reporter (200 KB target) with --strict opt-in"

key-files:
  created:
    - frontend/playwright.config.ts
    - frontend/scripts/check-bundle-budget.mjs
  modified:
    - frontend/package.json
    - frontend/package-lock.json
    - frontend/vite.config.ts
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/CourtCalibrationModal.tsx
    - frontend/src/components/DrillPlanModal.tsx
    - frontend/src/components/LiveCameraDock.tsx
    - frontend/src/components/VideoAnalysisDock.tsx

key-decisions:
  - "Verified @playwright/test@1.65.2 npm registry metadata (official github.com/microsoft/playwright, scripts: {}) before installing Chromium only."
  - "Kept postbuild check-bundle-budget.mjs advisory (exit 0 on warnings) with --strict opt-in for exit 1, enforcing dist/ path containment before file reads."

patterns-established:
  - "All fixed overlay containers (drawers and modals) apply env(safe-area-inset-top) and env(safe-area-inset-bottom) padding so close controls clear notched iOS safe areas."
  - "All LiveCameraDock interactive controls maintain >= 44px minimum touch-target height."

requirements-completed:
  - QA-01
  - QA-02
  - QA-03

# Metrics
duration: 6 min
completed: 2026-12-08
---

# Phase 18 Plan 01: Playwright & Build-Guardrail Foundation Summary

**Playwright Chromium E2E runner, Vitest `e2e/**` isolation, overlay safe-area/44px touch-target fixes with language-invariant `data-testid` hooks, and advisory `postbuild` bundle-budget guardrail (`110.55 KB` gz)**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-08T02:43:29Z
- **Completed:** 2026-12-08T02:49:39Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments
- Installed `@playwright/test@1.65.2` (Chromium-only), excluded `e2e/**` in `frontend/vite.config.ts`, created `frontend/playwright.config.ts` with fake camera stream launch flags, loopback `vite preview` `webServer`, and failure-only trace/screenshot artifacts, and wired `check:budget`, `postbuild`, `preview:lan`, `test:e2e`, and `test:e2e:full` scripts in `frontend/package.json`.
- Fixed missing `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` padding in `SettingsDrawer`, `CourtCalibrationModal`, and `DrillPlanModal`, upgraded all 4 `min-h-[40px]` buttons in `LiveCameraDock` to `min-h-[44px]`, and added 11 language-invariant `data-testid` hooks across overlays and docks.
- Implemented zero-dependency `frontend/scripts/check-bundle-budget.mjs` with `frontend/dist/` path traversal protection, advisory `postbuild` execution, lazy chunk isolation checks (`PersistentMediaDockHost-*.js` and `vision_bundle-*.js`), and `--strict` gate enforcement. Verified fresh production build at `110.55 KB` gzipped combined Entry JS (`104.76 KB`) + Entry CSS (`5.79 KB`) with both lazy chunks `[ISOLATED]`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Install Playwright Chromium, isolate Vitest, create playwright.config.ts, and wire package.json scripts** - `f88e360` (chore)
2. **Task 2: Fix overlay safe-area padding, upgrade 40px dock buttons to 44px, and add language-invariant E2E testids** - `38d65e7` (fix)
3. **Task 3: Implement advisory postbuild check-bundle-budget.mjs with lazy chunk isolation and --strict flag** - `876442f` (feat)

## Files Created/Modified
- `frontend/playwright.config.ts` - Chromium-only Playwright config (`workers: 2`, fake media stream args, `127.0.0.1:4173` `vite preview` server, failure-only artifacts).
- `frontend/scripts/check-bundle-budget.mjs` - Advisory `postbuild` gzipped Entry JS + Entry CSS budget reporter (`<= 200 KB` target) and lazy chunk isolation validator with `--strict` flag.
- `frontend/package.json` & `frontend/package-lock.json` - Added `@playwright/test` devDependency and `postbuild`, `check:budget`, `preview:lan`, `test:e2e`, `test:e2e:full` scripts.
- `frontend/vite.config.ts` - Added `exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**']` in Vitest `test` config.
- `frontend/src/components/SettingsDrawer.tsx` - Added safe-area top/bottom padding and `settings-close-btn`, `theme-btn-green`, `theme-btn-dark`, `open-calibration-btn`, `open-live-camera-btn`, `open-drill-plan-btn`, `open-video-analysis-btn` testids.
- `frontend/src/components/CourtCalibrationModal.tsx` - Added safe-area top/bottom padding and `calibration-close-btn` testid.
- `frontend/src/components/DrillPlanModal.tsx` - Added safe-area top/bottom padding and `drill-plan-close-btn` testid.
- `frontend/src/components/LiveCameraDock.tsx` - Upgraded 4 secondary buttons from `min-h-[40px]` to `min-h-[44px]` and added `live-camera-start-btn` testid.
- `frontend/src/components/VideoAnalysisDock.tsx` - Added `video-try-sample-btn` testid on Try Sample Rally button.

## Decisions Made
- Verified `@playwright/test@1.65.2` metadata on npm (`github.com/microsoft/playwright`, `scripts: {}`) before installation per T-18-SC.
- Enforced strict `dist/` containment (`resolved.startsWith(distDir + path.sep)`) and external URL filtering in `check-bundle-budget.mjs` per T-18-02.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Verification Results

- `cd frontend && npm test`: **PASS** — 33 test files passed, 197 tests passed (`e2e/**` excluded).
- `cd frontend && npm run typecheck`: **PASS** — 0 TypeScript errors.
- `cd frontend && npm run build`: **PASS** — Built cleanly and ran `postbuild` `check-bundle-budget.mjs` (`110.55 KB gz` combined Entry JS + Entry CSS, `PersistentMediaDockHost-YpgNiTEH.js` `13.70 KB gz [ISOLATED]`, `vision_bundle-BcjcqejJ.js` `44.97 KB gz [ISOLATED]`).
- `cd frontend && npm run check:budget -- --strict`: **PASS** — Exit code `0`.
- `cd frontend && npx playwright --version`: **PASS** — `Version 1.65.2`.

## Self-Check: PASSED

- Verified `frontend/playwright.config.ts` and `frontend/scripts/check-bundle-budget.mjs` exist on disk.
- Verified 3 atomic task commits (`f88e360`, `38d65e7`, `876442f`) in git history.
- Verified all acceptance criteria and plan-level verification commands pass.

## Next Phase Readiness
- Ready for `18-02-PLAN.md` (Multi-viewport Full Cartesian Playwright layout suite, Live Camera & Video Analysis dock persistence E2E specs, and 4-language zero-jargon guardrail sweep).
- Ready for `18-03-PLAN.md` (Real-Device Grassroots QA Protocol leveraging `npm run preview:lan`).

---
*Phase: 18-automated-multi-viewport-playwright-suite-real-device-valida*
*Completed: 2026-12-08*
