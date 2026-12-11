---
phase: 20-github-repository-hygiene-pwa-github-pages-deployment-cloud-
plan: 01
subsystem: frontend-pwa-and-tier2-client
tags:
  - pwa
  - github-pages
  - vite-base
  - onnx-worker
  - mediapipe
  - playwright
  - cold-start
  - i18n
requires: []
provides:
  - "Configurable VITE_BASE_PATH subpath PWA build (/ locally, /ShuttleCoach/ on GitHub Pages) across Vite, Workbox, ONNX worker, MediaPipe pose tracker, bundle-budget guardrail, and Playwright E2E runner"
  - "Bounded 45s Hugging Face Spaces cold-start retry loop in tier2Client.ts with AbortSignal cleanup and 4-language localized video.wakingUp status UX"
affects:
  - frontend/vite.config.ts
  - frontend/index.html
  - frontend/src/engine/onnxWorker.ts
  - frontend/src/perception/poseTracker.ts
  - frontend/scripts/check-bundle-budget.mjs
  - frontend/playwright.config.ts
  - frontend/e2e/helpers/navigation.ts
  - frontend/src/api/tier2Client.ts
  - frontend/src/hooks/useVideoAnalysis.ts
  - frontend/src/i18n/translations.ts
tech-stack:
  added: []
  patterns:
    - "normalizeBasePath(process.env.VITE_BASE_PATH) with import.meta.env.BASE_URL runtime asset resolution"
    - "Abortable bounded retry loop (sleepWithAbort + AbortSignal.any fallback) for cloud backend cold starts"
key-files:
  created: []
  modified:
    - frontend/vite.config.ts
    - frontend/index.html
    - frontend/src/engine/onnxWorker.ts
    - frontend/src/perception/poseTracker.ts
    - frontend/scripts/check-bundle-budget.mjs
    - frontend/playwright.config.ts
    - frontend/e2e/helpers/navigation.ts
    - frontend/src/api/tier2Client.ts
    - frontend/src/hooks/useVideoAnalysis.ts
    - frontend/src/i18n/translations.ts
    - frontend/src/api/tier2Client.test.ts
    - frontend/src/hooks/useVideoAnalysis.test.ts
    - frontend/src/i18n/translations.test.ts
    - frontend/src/components/VideoAnalysisDock.test.tsx
key-decisions:
  - "Default requestVideoUploadSession attemptTimeoutMs to 8000 ms and wakeBudgetMs to 45000 ms with 3000 ms retry delay, retrying only 502/503/504 and transient network/timeout errors while online."
  - "Preserve strict path-traversal guard (resolved.startsWith(distDir + path.sep)) in check-bundle-budget.mjs after stripping normalized VITE_BASE_PATH."
requirements-completed:
  - D-03
  - D-13
duration: 6 min
completed: 2026-12-11
---

# Phase 20 Plan 01: Subpath-Compatible PWA & HF Cold-Start Wake-Up UX Summary

**Configurable `VITE_BASE_PATH` subpath PWA packaging (`/` local, `/ShuttleCoach/` GitHub Pages) across Vite/Workbox/ONNX/MediaPipe/Playwright plus bounded 45s Hugging Face Spaces cold-start retry UX localized across EN, ID, MS, and TH.**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-12-11T00:59:36Z
- **Completed:** 2026-12-11T01:05:30Z
- **Tasks:** 2/2 completed
- **Files modified:** 14

## Accomplishments

- **Task 1 (`923f4e0` — D-03 Subpath Compatibility):**
  - Added `normalizeBasePath(process.env.VITE_BASE_PATH)` in `frontend/vite.config.ts`, wiring `base`, `VitePWA` manifest (`start_url`, `scope`, icon paths), and Workbox `navigateFallback` + `navigateFallbackDenylist` (`[/^\/api\//, /\/api\//]`) while keeping local `/api` proxy pinned to `http://127.0.0.1:6251`.
  - Updated `frontend/index.html` favicon and Apple touch icon `href` attributes to `%BASE_URL%icons/icon-192.svg`.
  - Replaced hardcoded `/ort/` and `/models/*.onnx` paths in `frontend/src/engine/onnxWorker.ts` and `/mediapipe/wasm` + `/models/pose_landmarker_lite.task` in `frontend/src/perception/poseTracker.ts` with `import.meta.env.BASE_URL`-derived URLs.
  - Updated `frontend/scripts/check-bundle-budget.mjs` to strip normalized `VITE_BASE_PATH` inside `resolveDistAsset()` while preserving the `distDir + path.sep` path-traversal guard (T-20-03).
  - Updated `frontend/playwright.config.ts` (`previewBaseUrl` for `use.baseURL` and `webServer.url`) and `frontend/e2e/helpers/navigation.ts` (`page.goto('./')`) for subpath-identical E2E runs.
- **Task 2 (`64bc8a0` — D-13 HF Cold-Start Wake-Up UX, TDD):**
  - Added `'video.wakingUp'` across all 4 language dictionaries in `frontend/src/i18n/translations.ts` (`EN`, `ID`, `MS`, `TH`) with plain-language copy and zero forbidden jargon.
  - Exported `VideoWakeRetryOptions`, `DEFAULT_WAKE_BUDGET_MS` (`45_000`), `DEFAULT_WAKE_RETRY_DELAY_MS` (`3_000`), and `DEFAULT_UPLOAD_SESSION_TIMEOUT_MS` (`8_000`) in `frontend/src/api/tier2Client.ts`, extending `requestVideoUploadSession` with an abortable bounded retry loop for `502`/`503`/`504` and transient network/timeout errors while online (never retrying `4xx` or offline states, T-20-05).
  - Wired `uploadAbortRef` in `frontend/src/hooks/useVideoAnalysis.ts` to pass `signal` and `onWakingUp` (`t('video.wakingUp', language)`) into `requestVideoUploadSession` and abort cleanly on `cancelAndReset` and unmount.
  - Added TDD unit tests covering all 5 behaviors across `tier2Client.test.ts`, `useVideoAnalysis.test.ts`, and `translations.test.ts`.

## Task Commits

1. **Task 1: Configure Vite subpath base, worker/perception asset URLs, bundle-budget script, and Playwright subpath navigation (D-03)** — `923f4e0`
2. **Task 2: Add Hugging Face cold-start wake-up retry UX and 4-language localization (D-13)** — `64bc8a0`

## Verification Results

- `cd frontend && npm run typecheck`: **PASS** (0 errors)
- `cd frontend && npm test`: **PASS** (34/34 test files, 212/212 tests passed)
- `cd frontend && VITE_BASE_PATH=/ShuttleCoach/ npm run build`: **PASS** (Workbox precached 30 entries; `dist/manifest.webmanifest` verified with `"start_url":"/ShuttleCoach/"`, `"scope":"/ShuttleCoach/"`, `"/ShuttleCoach/icons/icon-192.svg"`; `dist/index.html` verified with `/ShuttleCoach/assets/` and `/ShuttleCoach/icons/icon-192.svg`)
- `cd frontend && VITE_BASE_PATH=/ShuttleCoach/ node scripts/check-bundle-budget.mjs --strict`: **PASS** (`112.60 KB gz` combined entry JS+CSS `<= 200 KB gz`; `PersistentMediaDockHost` `14.31 KB gz [ISOLATED]`, `vision_bundle` `44.97 KB gz [ISOLATED]`)

## Deviations from Plan

### Auto-fixed Issues

1. **[Rule 1 - Bug/Test Update] Updated `VideoAnalysisDock.test.tsx` spy assertion for 3-arg `requestVideoUploadSession` call**
   - **Found during:** Task 2 full `npm test` verification
   - **Issue:** `frontend/src/components/VideoAnalysisDock.test.tsx:486` asserted `expect(sessionSpy).toHaveBeenCalledWith(expect.objectContaining({ camera_angle: 'high_angle' }))` with 1 argument, which failed once `useVideoAnalysis` passed `(payload, undefined, { signal, onWakingUp })`.
   - **Fix:** Updated the assertion to expect the 3-argument call including `undefined` and `{ signal: expect.any(AbortSignal), onWakingUp: expect.any(Function) }`.
   - **Files modified:** `frontend/src/components/VideoAnalysisDock.test.tsx`
   - **Verification:** `cd frontend && npm test` (34/34 files, 212/212 tests passed)
   - **Commit:** `64bc8a0`

**Total deviations:** 1 auto-fixed (Rule 1). **Impact:** Minimal — kept existing component test aligned with the new wake-up options argument.

## Self-Check: PASSED

- All 14 modified files verified on disk and committed atomically across `923f4e0` and `64bc8a0`.
- All Task 1 and Task 2 acceptance criteria and plan-level verification commands passed.
- Ready for Plan 20-02.
