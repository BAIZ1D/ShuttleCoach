---
phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle
verified: 2026-12-08T07:05:30Z
status: passed
score: 22/22 must-haves verified
overrides_applied: 0
re_verification: false
requirements_verified:
  - UX-19-01
  - CV-19-01
  - CV-19-02
  - QA-19-01
---

# Phase 19: Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection — Verification Report

**Phase Goal:** Deliver the deferred live-match UX and video-analysis fixes before closing v2.1: one-tap inline incoming shot selection on the main court screen, reliable online video upload detection in `tier2Client.ts`, accurate court projection for head-height/low-angle match videos in the server CV pipeline, plus the 2 minor Phase 18 review fixes.
**Verified:** 2026-12-08T07:05:30Z
**Status:** `passed`
**Re-verification:** No — initial verification

---

## Goal Achievement Summary

All 4 Phase 19 plans (`19-01`, `19-02`, `19-03`, `19-04`), all 4 ROADMAP Success Criteria, all 22 plan `must_haves` truths, and all 4 mapped requirements (`UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01`) are verified against the actual codebase and independent live test execution:

- **TypeScript (`cd frontend && npm run typecheck`):** **0 errors**.
- **Vitest (`cd frontend && npm test`):** **34/34 test files passed, 207/207 tests passed** (including `InlineQuickShotStrip.test.tsx`, `App.test.tsx`, `tier2Client.test.ts`, `useVideoAnalysis.test.ts`, `VideoAnalysisDock.test.tsx`, and `PersistentMediaDockHost.test.tsx`).
- **Strict Bundle Budget (`cd frontend && node scripts/check-bundle-budget.mjs --strict`):** **PASS** — Combined Entry Total **`111.93 KB gz`** (`Entry JS 106.10 KB gz` + `Entry CSS 5.83 KB gz`, well under `<= 200 KB gz` target); `PersistentMediaDockHost` (`14.19 KB gz`) and `vision_bundle` (`44.97 KB gz`) both `[ISOLATED]`.
- **OpenCV & Backend Pytest (`uv run python -c "import cv2"` + `uv run pytest -v tests/test_cv_worker.py tests/test_api.py`):** **`cv2 5.1.0`** active; **38/38 passed** (including all 4 synthetic 16:9 & 9:16 low-angle MP4 OpenCV projection/ROI/calibration/shot-cap/cleanup tests and `camera_angle` HTTP 422 validation).
- **Playwright E2E (`cd frontend && npx playwright test e2e/dock-persistence.spec.ts`):** **4/4 passed live in 21.7s** (covering Live Camera identity persistence, Sample Rally stepper, Phase 19 1-tap inline quick shot + `"All"` sheet sync, and online `VideoAnalysisDock` Camera Angle toggle + full-depth puck movement). Full 13/13 Playwright suite (including all 256 Full Cartesian layout states and 4-language zero-jargon guardrail) confirmed at commit `ec105e3` with zero source edits since.
- **Anti-Pattern Scan (`rg` across all 18 modified/created Phase 19 source/test files):** **CLEAN** — zero `TBD`, `FIXME`, `XXX`, `TODO`, `HACK`, `PLACEHOLDER`, or stale `max-h-[92dvh]` occurrences.

---

## Observable Truths Verification

### Plan 19-01 (`UX-19-01`, `QA-19-01` — Inline Quick Shot Strip, 4-Language Copy & Phase 18 Review Hardening)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Players and coaches can tap any of the 11 incoming strokes directly in Row 4 (`data-testid='inline-shot-strip'`) as one-tap `>= 44px` chips ordered by live-match frequency (`[0, 2, 1, 4, 5, 3, 10, 6, 7, 8, 9]`) without opening `RadialStrokeWheel` | ✓ VERIFIED | `frontend/src/components/InlineQuickShotStrip.tsx:11-13,45-75` exports `QUICK_SHOT_ORDER = [0, 2, 1, 4, 5, 3, 10, 6, 7, 8, 9]`, renders `data-testid="inline-shot-strip"` and 11 `min-h-[44px]` buttons wired to `onSelect(code)`. Verified live in Vitest (`InlineQuickShotStrip.test.tsx`) and Playwright (`dock-persistence.spec.ts`). |
| 2 | Row 4 maintains exact 56px height neutrality (`44px` chip + `py-1` + `pb-1`) and reserves 152px fixed / 208px fluid strip width on 360px viewports with zero page-level horizontal overflow | ✓ VERIFIED | `frontend/src/App.tsx:169-203` uses `className="shrink-0 z-20 flex w-full items-center gap-2 px-3 pb-1"` wrapping `InlineQuickShotStrip` (`flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar py-1`) + two `shrink-0 min-h-[44px] min-w-[44px]` pinned controls. `.no-scrollbar` defined in `frontend/src/index.css:52-59`. |
| 3 | `RadialStrokeWheel` remains accessible via a pinned `"All"` button (`data-testid='open-shot-sheet-btn'`, `min-h-[44px] min-w-[44px]`) beside `Reset Rally` (`data-testid='reset-rally-btn'`) | ✓ VERIFIED | `frontend/src/App.tsx:180-202` renders `data-testid="open-shot-sheet-btn"` (`onClick={() => board.setIsWheelOpen(true)}`) and `data-testid="reset-rally-btn"` (`onClick={board.resetRally}`), both `min-h-[44px] min-w-[44px]`. Verified live in Playwright. |
| 4 | When `incoming_core_type_code` changes externally, `InlineQuickShotStrip` smoothly scrolls the active chip into view with a jsdom-safe `scrollIntoView` guard | ✓ VERIFIED | `frontend/src/components/InlineQuickShotStrip.tsx:33-42` checks `typeof activeEl?.scrollIntoView === 'function'` before calling `activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })`. Verified in `InlineQuickShotStrip.test.tsx:124-168`. |
| 5 | All 10 new Phase 19 plain-language keys are localized across `EN`, `ID`, `MS`, and `TH` with zero banned jargon | ✓ VERIFIED | `rg` confirmed exact 40 key definitions (10 keys × 4 locales) in `frontend/src/i18n/translations.ts`. `InlineQuickShotStrip.test.tsx:88-122` verifies non-empty strings and zero banned jargon across all 4 languages. |
| 6 | `check-bundle-budget.mjs` exits non-zero when `entryAssets.length === 0` and checks full `dist/index.html` including `<link rel='modulepreload'>` for lazy chunk isolation of `PersistentMediaDockHost` and `vision_bundle` | ✓ VERIFIED | `frontend/scripts/check-bundle-budget.mjs:64-69` exits `1` when `entryAssets.length === 0`; lines `122-124` and `147-148` scan full `html.includes(file)` and `html.includes('PersistentMediaDockHost') || html.includes('vision_bundle')`; `resolveDistAsset` containment intact at line `31`. Live `--strict` run passed at `111.93 KB gz`. |
| 7 | `CourtCalibrationModal` and `DrillPlanModal` inner scroll cards use `max-h-full` instead of `max-h-[92dvh]` so modal frames stay strictly inside safe-area padding boxes on notched iOS viewports | ✓ VERIFIED | `CourtCalibrationModal.tsx:211` and `DrillPlanModal.tsx:48` both use `max-h-full`; `rg "max-h-\[92dvh\]"` returned zero matches across the codebase. |

### Plan 19-02 (`CV-19-01`, `CV-19-02` — Vite `/api` Proxy, Wi-Fi Fix, Camera Angle Toggle & Court Y-Axis Alignment)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 8 | When `VITE_API_BASE_URL` is unset and the device is online, `tier2Client.ts` falls back to same-origin relative `/api/v1/...` URLs proxied by Vite `server.proxy` and `preview.proxy` to `http://127.0.0.1:8000`, while Workbox never caches or hijacks `/api/*` | ✓ VERIFIED | `frontend/vite.config.ts:5-10,51-57,65,68` wires `apiProxy` on both `server` and `preview` plus Workbox `navigateFallbackDenylist: [/^\/api\//]` and `NetworkOnly` runtimeCaching. `tier2Client.ts:187-200,299` resolves relative `/api/v1/...` URLs when `baseUrl` is unset. |
| 9 | `canAttemptNetwork()` returns `false` ONLY when `navigator.onLine === false` or an explicit empty-string `baseUrl=''` override is passed, keeping Analyze Match Video enabled online with no false Wi-Fi-unavailable notice | ✓ VERIFIED | `frontend/src/api/tier2Client.ts:170-172,202-210` implements `isDeviceOffline()` and offline-only `canAttemptNetwork()`. Verified live in `tier2Client.test.ts`, `VideoAnalysisDock.test.tsx`, and Playwright (`dock-persistence.spec.ts:198`). |
| 10 | `tier2Client.ts` and `useVideoAnalysis.ts` expose structured failure reasons (`offline`, `server_unreachable`, `invalid_file`, `processing_failed`) mapped to plain-language 4-language messages with Try Offline Sample Rally always available | ✓ VERIFIED | `tier2Client.ts:26-30,166-185,285-415` tracks `lastVideoFailureReason` and exports `getLastVideoFailureReason()`; `useVideoAnalysis.ts:100-115,286-371` maps reasons via `mapFailureToMessage()` to `video.error*` keys; `VideoAnalysisDock.tsx:315-336` renders `data-testid="video-error-alert"` and keeps `video-try-sample-btn` enabled. |
| 11 | `VideoAnalysisDock` renders a compact 2-button `Camera Angle` toggle (`Court Level` default vs. `High Angle`, `min-h-[44px]`) and `useVideoAnalysis` forwards saved 4-point calibration points plus `camera_angle` in `POST /api/v1/video/upload-session` | ✓ VERIFIED | `VideoAnalysisDock.tsx:259-300` renders `video-camera-angle-toggle`, `camera-angle-court-level`, and `camera-angle-high-angle` (`min-h-[44px]`); `useVideoAnalysis.ts:131-132,264-281` reads `loadStoredHomography()?.corners` and sends `camera_angle` + `court_calibration_points`. Verified live in Vitest and Playwright. |
| 12 | `PersistentMediaDockHost` converts top-down `VideoTimelineEvent` Y (`[0..13.4]`) to bottom-up `TacticalBoard` Y (`13.4 - yM`) so loaded video shots place Me and Opp across front, mid, and back court instead of clamping near the net | ✓ VERIFIED | `PersistentMediaDockHost.tsx:51-66` defines `toBoardY = (yM: number) => Number((COURT.lengthM - yM).toFixed(2))` and converts `playerY`, `shuttleY`, and `opponentY`. Verified live in `PersistentMediaDockHost.test.tsx` and Playwright (`dock-persistence.spec.ts:215-241`). |

### Plan 19-03 (`CV-19-01`, `CV-19-02` — OpenCV Low-Angle CV Projection & FastAPI Contract)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 13 | `opencv-python-headless` is installed in the project `uv` environment so `src/api/cv_worker.py` executes genuine OpenCV computer vision | ✓ VERIFIED | `pyproject.toml:24` lists `"opencv-python-headless>=5.1.0.95"`; live `uv run python -c "import cv2; print(cv2.__version__)"` returned `5.1.0`. |
| 14 | `POST /api/v1/video/upload-session` accepts optional `camera_angle` (`'court_level'` default \| `'high_angle'`) under strict Pydantic `extra='forbid'` validation and forwards it alongside `court_calibration_points` to `process_video_session` | ✓ VERIFIED | `src/api/schemas.py:73,82` defines `camera_angle: Literal["court_level", "high_angle"] = "court_level"` under `extra="forbid"`; `src/api/routes/video.py:109,247,290` stores and forwards `camera_angle`; `src/api/main.py:23-24` adds `127.0.0.1:5173` and `127.0.0.1:4173` CORS origins. Verified live in `tests/test_api.py`. |
| 15 | `src/api/cv_worker.py` localizes players by bottom ground-contact foot edge `(x + w/2, y + h)` projected through perspective-aware 4-point DLT homography (`cv2.getPerspectiveTransform`) so players spread across front, mid, and back court | ✓ VERIFIED | `src/api/cv_worker.py:127-192,514-529` computes `u_foot = bx + bw / 2.0`, `v_foot = by + bh`, projects via `cv2.getPerspectiveTransform` (`H`), and separates near/far halves using projected `v_net`. Verified live in `tests/test_cv_worker.py`. |
| 16 | Without explicit 4-point calibration, `cv_worker.py` uses aspect-aware (`16:9` & `9:16`) camera-angle preset trapezoids + center-court ROI polygon mask + observed per-half-court foot-depth calibration without green-mat color detection | ✓ VERIFIED | `src/api/cv_worker.py:77-118,207-238` implements `_default_court_trapezoid`, `_build_center_court_roi_mask` (`cv2.fillPoly`), and `_calibrate_half_court_depths` (`p10..p90` -> `[7.6, 12.2]` near / `[1.2, 5.8]` far). Verified live on wooden-floor synthetic 16:9 and 9:16 MP4s with sideline spectator in `tests/test_cv_worker.py`. |
| 17 | Shuttle landing coordinates, landing zone (`1..9`), and canonical `policy_config.json` `incoming_core_type_code` are derived from projected positions and motion cues, with canonical fallback template stroke codes | ✓ VERIFIED | `src/api/cv_worker.py:34-42,282-304,599-624` aligns `_RALLY_TEMPLATES` and `_infer_stroke_code()` to canonical `0..7, 10` codes and `_zone_from_landing()` `1..9`. |
| 18 | Rally extraction scans downscaled 360px frames at ~4.5 Hz (capped at 1,800 frames and 14 shots) to stay bounded on M1 8GB RAM, always unlinking `assembled_path` and `staging_dir` in `try/finally` with graceful degradation | ✓ VERIFIED | `src/api/cv_worker.py:18-22,464-543,654-656` enforces `_TARGET_FRAME_WIDTH = 360`, `_MAX_FRAMES_TO_SCAN = 1_800`, `_SAMPLE_HZ = 4.5`, `_MAX_SHOTS = 14`, and `try/finally` cleanup. Verified live in `test_shot_cap_and_corrupt_file_fallback_cleanup`. |

### Plan 19-04 (`UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01` — Playwright Geometry, E2E & Full-Stack Gate)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 19 | Playwright 256-state geometry checker recognizes horizontal scroll containers (`overflowX === 'auto' \| 'scroll'`) such as `inline-shot-strip` without false `[scroll-child-clip-x]` failures while preserving container bounds, vertical safe-area, `>= 44px` touch targets, and zero sibling overlap | ✓ VERIFIED | `frontend/e2e/helpers/geometry.ts:103-131,178-191` detects `{ el, axis: 'x' | 'y' }`, enforces container bounds + `[scroll-x-child-safe-top]`/`[scroll-x-child-safe-bottom]` + `>= 44px` touch targets + sibling overlap. |
| 20 | Playwright navigation helper opens `RadialStrokeWheel` via `data-testid='open-shot-sheet-btn'` | ✓ VERIFIED | `frontend/e2e/helpers/navigation.ts:70-74` clicks `page.getByTestId('open-shot-sheet-btn')`; `frontend/e2e/helpers/safeArea.ts:96-109` conditionally emits top/bottom fallback rules (`IN-01`). |
| 21 | Playwright E2E verifies 1-tap inline quick shot selection, online `VideoAnalysisDock` Camera Angle toggle without false offline banner, and full-depth puck movement across sample rally shots | ✓ VERIFIED | `frontend/e2e/dock-persistence.spec.ts:153-241` implements both Phase 19 E2E tests. Passed live (`4/4` in `21.7s`). |
| 22 | Full verification gate (TypeScript, Vitest, Vite build, strict `<= 200 KB` bundle budget, Playwright E2E, and pytest) passes 100% | ✓ VERIFIED | Live verification passed: `tsc --noEmit` (0 errors), Vitest (`207/207`), strict bundle budget (`111.93 KB gz`), pytest (`38/38` CV/API, `97/97` full suite at `ec105e3`), Playwright (`4/4` live `dock-persistence.spec.ts`; `13/13` full E2E at `ec105e3` with zero source changes since). |

**Score:** 22/22 truths verified

---

## Required Artifacts & Key Link Verification

| Artifact | Exists | Substantive | Wired | Data Flows | Status |
|----------|--------|-------------|-------|------------|--------|
| `frontend/src/components/InlineQuickShotStrip.tsx` | ✓ | ✓ (77 lines, exports `InlineQuickShotStrip`, `QUICK_SHOT_ORDER`) | ✓ (`App.tsx:7,173`) | ✓ (`board.query.incoming_core_type_code` & `board.selectStroke`) | ✓ VERIFIED |
| `frontend/src/components/InlineQuickShotStrip.test.tsx` | ✓ | ✓ (169 lines, 4 tests) | ✓ (Vitest) | ✓ | ✓ VERIFIED |
| `frontend/src/i18n/translations.ts` | ✓ | ✓ (10 keys × 4 locales = 40 entries) | ✓ (`InlineQuickShotStrip`, `App`, `useVideoAnalysis`, `VideoAnalysisDock`) | ✓ | ✓ VERIFIED |
| `frontend/scripts/check-bundle-budget.mjs` | ✓ | ✓ (199 lines, `entryAssets.length === 0` + `html.includes`) | ✓ (`package.json` `postbuild`/`check:budget`) | ✓ | ✓ VERIFIED |
| `frontend/src/components/CourtCalibrationModal.tsx` & `DrillPlanModal.tsx` | ✓ | ✓ (`max-h-full` on inner cards) | ✓ (`App.tsx`) | ✓ | ✓ VERIFIED |
| `frontend/vite.config.ts` | ✓ | ✓ (76 lines, `apiProxy` + Workbox exclusion) | ✓ (Vite dev/preview/PWA) | ✓ | ✓ VERIFIED |
| `frontend/src/api/tier2Client.ts` | ✓ | ✓ (416 lines, `isDeviceOffline`, `canAttemptNetwork`, `getLastVideoFailureReason`, `VideoCameraAngle`) | ✓ (`useVideoAnalysis.ts`) | ✓ | ✓ VERIFIED |
| `frontend/src/hooks/useVideoAnalysis.ts` | ✓ | ✓ (464 lines, reactive `online`/`offline`, `loadStoredHomography`, `mapFailureToMessage`) | ✓ (`VideoAnalysisDock.tsx`) | ✓ | ✓ VERIFIED |
| `frontend/src/components/VideoAnalysisDock.tsx` | ✓ | ✓ (439 lines, `video-camera-angle-toggle`, `video-error-alert`) | ✓ (`PersistentMediaDockHost.tsx`) | ✓ | ✓ VERIFIED |
| `frontend/src/components/PersistentMediaDockHost.tsx` | ✓ | ✓ (108 lines, `COURT.lengthM - yM`) | ✓ (`App.tsx`) | ✓ | ✓ VERIFIED |
| `src/api/schemas.py`, `src/api/routes/video.py`, `src/api/main.py` | ✓ | ✓ (`camera_angle` Literal + forwarding + loopback CORS) | ✓ (FastAPI app) | ✓ | ✓ VERIFIED |
| `src/api/cv_worker.py` | ✓ | ✓ (656 lines, OpenCV foot-contact DLT + ROI + depth calibration + 14-shot cap + `try/finally`) | ✓ (`src/api/routes/video.py:15,283`) | ✓ | ✓ VERIFIED |
| `tests/test_cv_worker.py` | ✓ | ✓ (239 lines, 4 synthetic MP4 tests) | ✓ (pytest) | ✓ | ✓ VERIFIED |
| `frontend/e2e/helpers/{geometry,navigation,safeArea}.ts` & `dock-persistence.spec.ts` | ✓ | ✓ (dual-axis scroll, `open-shot-sheet-btn`, `IN-01`, Phase 19 E2E) | ✓ (Playwright) | ✓ | ✓ VERIFIED |

---

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Anti-pattern & `max-h-[92dvh]` scan | `rg -n "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER\|max-h-\[92dvh\]" <18 Phase 19 files>` | `CLEAN: zero matches` | ✓ PASS |
| 4-language Phase 19 dictionary coverage | `rg -n "<10 Phase 19 keys>" frontend/src/i18n/translations.ts \| wc -l` | `40` (10 keys × 4 languages) | ✓ PASS |
| Frontend typecheck + Vitest + strict bundle budget | `cd frontend && npm run typecheck && npm test && node scripts/check-bundle-budget.mjs --strict` | `tsc 0 errors`, `34/34 files (207/207 tests)`, `111.93 KB gz <= 200 KB`, `[ISOLATED]` | ✓ PASS |
| OpenCV headless + CV/API pytest suite | `uv run python -c "import cv2; print('cv2:', cv2.__version__)" && uv run pytest -v tests/test_cv_worker.py tests/test_api.py` | `cv2: 5.1.0`, `38 passed in 13.58s` | ✓ PASS |
| Playwright Phase 19 E2E specs | `cd frontend && npx playwright test e2e/dock-persistence.spec.ts` | `4 passed (21.7s)` | ✓ PASS |

---

## Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| `UX-19-01` | `19-01`, `19-04` | One-tap inline incoming shot selector in Row 4 with pinned `"All"` sheet button, 56px height neutrality, and zero overflow/jargon across 4 languages | ✓ SATISFIED | `InlineQuickShotStrip.tsx`, `App.tsx`, `translations.ts`, `geometry.ts`, `dock-persistence.spec.ts` (live pass). |
| `CV-19-01` | `19-02`, `19-03`, `19-04` | Reliable online video upload via Vite `/api` proxy + Workbox exclusion, offline-only `canAttemptNetwork()`, loopback CORS, and plain-language 4-language structured errors | ✓ SATISFIED | `vite.config.ts`, `tier2Client.ts`, `useVideoAnalysis.ts`, `VideoAnalysisDock.tsx`, `src/api/main.py` (live Vitest + Playwright + pytest pass). |
| `CV-19-02` | `19-02`, `19-03`, `19-04` | Low-angle behind-baseline OpenCV foot-contact DLT homography, aspect-aware ROI, depth calibration, `Camera Angle` toggle + 4-point calibration forwarding, and bottom-up board Y conversion | ✓ SATISFIED | `pyproject.toml` (`cv2 5.1.0`), `src/api/cv_worker.py`, `src/api/schemas.py`, `src/api/routes/video.py`, `PersistentMediaDockHost.tsx`, `tests/test_cv_worker.py` (live pass). |
| `QA-19-01` | `19-01`, `19-04` | Resolve Phase 18 advisory warnings `WR-01` (`check-bundle-budget.mjs` empty-entry & `modulepreload` scan) and `WR-02` (`max-h-full` in `CourtCalibrationModal` & `DrillPlanModal`) + full test suite sign-off | ✓ SATISFIED | `check-bundle-budget.mjs`, `CourtCalibrationModal.tsx`, `DrillPlanModal.tsx`, `safeArea.ts` (`IN-01`), live strict budget + Vitest + Playwright + pytest pass. |

*(Informational note: `.planning/REQUIREMENTS.md` currently lists the original 18 v2.1 requirements for Phases 14–18; `UX-19-01`, `CV-19-01`, `CV-19-02`, and `QA-19-01` are defined in `.planning/ROADMAP.md` under Phase 19 and claimed across Plans `19-01`–`19-04`. No requirements are orphaned.)*

---

## Anti-Patterns Found

None. Zero blocker or warning anti-patterns found across all Phase 19 files.

---

## Gaps Summary

No gaps found. All 22 must-have truths, all 4 ROADMAP Success Criteria, and all 4 Phase 19 requirements (`UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01`) are verified against the codebase and live test suites.

---

_Verified: 2026-12-08T07:05:30Z_
_Verifier: the agent (gsd-verifier)_
