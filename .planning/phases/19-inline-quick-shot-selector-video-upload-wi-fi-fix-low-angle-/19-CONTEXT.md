# Phase 19: Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection - Context

**Gathered:** 2026-12-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver the deferred live-match UX and video-analysis fixes before closing Milestone v2.1 (`UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01`):
- Add a fast one-tap inline incoming shot selector directly on the main court screen (Row 4) while keeping zero overflow/clipping across all 256 Full Cartesian Playwright layout states and preserving the `<= 200 KB` gzipped advisory main-shell budget.
- Fix false Wi-Fi-unavailable / offline errors in `tier2Client.ts` and `useVideoAnalysis.ts` so online match video uploads succeed against a reachable FastAPI backend (via `VITE_API_BASE_URL` or same-origin `/api` Vite proxy) or report an exact plain-language backend-unreachable error.
- Upgrade server-side video CV analysis (`src/api/cv_worker.py` + `useVideoAnalysis.ts` / `VideoAnalysisDock.tsx`) for behind-baseline head-height / low-angle match footage so players project accurately across the full court depth (front, mid, and back court) instead of collapsing near the net (`y ≈ 6.7 m`).
- Resolve the 2 advisory warnings from `18-REVIEW.md` (`WR-01`: `check-bundle-budget.mjs` `modulepreload`/empty-entry guard; `WR-02`: `max-h-full` in `CourtCalibrationModal` & `DrillPlanModal`) and verify all Vitest, Playwright, and pytest suites pass.

Out of scope for Phase 19: Doubles match tactical modeling (`DOUBLES-01`), Live Camera pose-tracker rewrites, heavy third-party UI/CV/i18n libraries, or native app store binaries.

</domain>

<decisions>
## Implementation Decisions

### Inline Quick Shot Selector (`UX-19-01`)
- **D-01:** Replace the single `Change Shot · [Active]` button in Row 4 (`data-testid="court-action-strip"`) with a **single-row horizontal scrollable shot strip** (`overflow-x-auto`) containing all 11 incoming strokes as one-tap rounded chips (`min-h-[44px]` touch targets, `shrink-0`) so zero vertical height is taken away from Row 3 (`CourtCanvas`) on `360×640` screens.
- **D-02:** Keep **`RadialStrokeWheel` accessible via a compact `"All"` grid button** pinned on Row 4 next to `Reset Rally` (`min-h-[44px]`, `min-w-[44px]`), allowing coaches who prefer seeing all 11 strokes at once in a 2-column sheet to open it while keeping 1-tap inline selection primary (and preserving existing Phase 18 Playwright sheet coverage).
- **D-03:** Order the inline strip by **live-match frequency** — most frequent rally shots first (`Smash`, `Clear`, `Drop`, `Net`, `Lift/Lob`, `Drive`, `Serve Start`, followed by the remaining strokes) — and **auto-scroll the active chip smoothly into view** whenever `incoming_core_type_code` changes externally (from `RadialStrokeWheel`, `SettingsDrawer`, Live Camera, or Video Analysis rally stepper).
- **D-04:** Preserve clean sports-app styling (`getChromeTokens(theme)` Green/Dark tokens, smooth rounded controls without AI-like icon clutter), full 4-language (`EN`/`ID`/`MS`/`TH`) localized stroke names via `getLocalizedStrokeName()`, zero page-level horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`), and zero sibling touch-target overlap across all 256 Full Cartesian Playwright states.

### Video Upload Wi-Fi Fix (`CV-19-01`)
- **D-05:** Implement **smart backend URL resolution + Vite dev/preview proxy**: in `frontend/src/api/tier2Client.ts`, use `VITE_API_BASE_URL` when explicitly configured; otherwise fall back to **same-origin relative paths** (`/api/v1/...`), paired with Vite `server.proxy` and `preview.proxy` forwarding `/api` → `http://127.0.0.1:8000` (and ensuring Workbox Service Worker `navigateFallbackDenylist` / `NetworkOnly` never intercepts `/api/*`). This enables zero-config local desktop and LAN phone video uploads without CORS issues.
- **D-06:** Separate **device offline** (`navigator.onLine === false`) from **backend unreachable**: `canAttemptNetwork()` must only return `false` when the browser is actually offline (`navigator.onLine === false`) or when a caller explicitly passes an empty override in unit tests where needed; keep the Analyze button enabled whenever the device is online.
- **D-07:** Return **structured failure reasons** from `tier2Client.ts` / `useVideoAnalysis.ts` (`offline`, `server_unreachable`, `invalid_file`, `processing_failed`) mapped to **plain, zero-jargon 4-language messages** (`EN`, `ID`, `MS`, `TH`) — never falsely claiming Wi-Fi/internet is unavailable when the backend server is simply not running or unreachable, and always offering `"Try Sample Rally"` as the offline/demo fallback.

### Low-Angle / Head-Height CV Projection (`CV-19-02`)
- **D-08:** Upgrade `src/api/cv_worker.py` to perform **real OpenCV player foot / ground-contact localization + perspective-aware 4-point DLT homography** tuned for **behind-baseline longitudinal footage (~1.7–2.2 m head/fence height)** — projecting the bottom ground-contact edge of each player's foreground/motion region rather than bounding-box center so players spread accurately across front, mid, and back court instead of collapsing near the net (`y ≈ 6.7 m`).
- **D-09:** Pass saved 4-point calibration points (`loadStoredHomography()?.pixelPoints` or equivalent stored points) plus a new **`camera_angle` hint (`"court_level"` | `"high_angle"`)** from `useVideoAnalysis.ts` in `POST /api/v1/video/upload-session` (`VideoUploadSessionRequest`), and add a compact, plain-language **Camera Angle toggle (`Court Level` default vs. `High Angle`)** in `VideoAnalysisDock` localized across `EN`/`ID`/`MS`/`TH` with zero technical jargon.
- **D-10:** When no 4-point calibration is saved, estimate court boundaries using a **camera-angle preset trapezoid + observed per-half-court player-foot depth calibration** across the clip (rather than relying on green-mat color detection, so rural wooden, concrete, and outdoor school courts work equally reliably).
- **D-11:** Support **both Landscape (16:9) and Portrait (9:16)** phone recordings by adapting the default low-angle trapezoid to the frame aspect ratio, and apply a **center-court ROI mask** that suppresses outer sideline margins (adjacent courts and spectators).
- **D-12:** Derive **shuttle landing coordinates (`incoming_landing_x_m`, `incoming_landing_y_m`, `incoming_landing_zone`) and `incoming_core_type_code`** from projected player positions and rally motion cues (anchoring landing near the receiving player's projected contact point clamped inside BWF bounds, inferring Clear/Drop/Net/Smash/Lift/Drive/Serve from zone depth + vertical/speed cues) instead of fixed template coordinates.
- **D-13:** Increase rally extraction resolution from 6 shots (~2 Hz) to **up to 12–15 shots (~4–5 Hz scan)** on downscaled frames (e.g., 320–480 px wide) to stay bounded and fast on Apple Silicon M1 (8GB RAM), with **graceful degradation + depth-spread guarantees** when a player is temporarily occluded, lighting is noisy, or OpenCV cannot decode the clip (never collapsing both players onto `y ≈ 6.7 m`).

### Phase 18 Review Advisory Fixes (`QA-19-01`)
- **D-14:** Resolve `WR-01` in `frontend/scripts/check-bundle-budget.mjs`: exit non-zero if `entryAssets.length === 0` (preventing silent `0.00 KB` passes), and check full `dist/index.html` (including `<link rel="modulepreload">`) for lazy chunk isolation of `PersistentMediaDockHost` and `vision_bundle`.
- **D-15:** Resolve `WR-02` in `frontend/src/components/CourtCalibrationModal.tsx` and `frontend/src/components/DrillPlanModal.tsx`: replace `max-h-[92dvh]` on inner scroll cards with `max-h-full` so modal frames stay strictly inside their safe-area padding boxes on notched iOS viewports (`390×844`, `428×926`).

### the agent's Discretion
- Exact `data-testid` naming for the new inline shot strip, individual inline stroke chips, the `"All"` sheet trigger button, and the `VideoAnalysisDock` Camera Angle toggle (ensuring clean integration with `frontend/e2e/layout-matrix.spec.ts` and `jargon-guardrail.spec.ts`).
- Exact CSS fade-edge hint / scrollbar hiding (`no-scrollbar`) on the horizontal shot strip so it looks crisp on iOS Safari and Android Chrome.
- Exact OpenCV foreground/motion contour parameters, frame downscale width, low-angle trapezoid normalized coordinates for 16:9 vs. 9:16, and optional `IN-01` polish in `frontend/e2e/helpers/safeArea.ts`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Requirements
- `.planning/ROADMAP.md` — Phase 19 goal, dependencies (Phase 18), and 4 success criteria
- `.planning/REQUIREMENTS.md` — v2.1 out-of-scope guardrails (`<= 200 KB` gzipped main shell, zero heavy UI/i18n libraries)
- `.planning/PROJECT.md` — Apple Silicon M1 (8GB RAM) constraint, `< 50 ms` local ONNX inference, rural SEA grassroots smartphone context
- `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/18-REVIEW.md` — Exact `WR-01` and `WR-02` (plus optional `IN-01`) fixes required for `QA-19-01`
- `.planning/phases/16-intuitive-shot-visualization-plain-language-localized-ux/16-CONTEXT.md` — 4-language (`EN`/`ID`/`MS`/`TH`) zero-jargon dictionary rules and banned strings list
- `.planning/phases/17-persistent-collapsible-split-mini-player-media-dock/17-CONTEXT.md` — Row 2 persistent collapsible `VideoAnalysisDock` and rally stepper contracts
- `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/18-CONTEXT.md` — 256-state Full Cartesian Playwright geometry rules (`>= 44px` primary touch targets, zero overflow, zero overlap)

### Primary Source Files Affected
- `frontend/src/App.tsx` — Row 4 (`data-testid="court-action-strip"`) inline horizontal scrollable shot strip + `"All"` sheet button + `Reset Rally`
- `frontend/src/components/RadialStrokeWheel.tsx` — Preserved 2-column full stroke sheet triggered by the Row 4 `"All"` button
- `frontend/src/config/policyConfig.ts` — Canonical `STROKE_OPTIONS` (codes `0..10`) for match-frequency ordering
- `frontend/src/api/tier2Client.ts` — Smart base URL resolution (same-origin `/api` fallback when `VITE_API_BASE_URL` unset), `canAttemptNetwork()` offline-only check, structured upload/network error results, `camera_angle` payload field
- `frontend/src/hooks/useVideoAnalysis.ts` — Distinguish offline vs. server-unreachable errors, pass saved 4-point calibration points & `cameraAngle` state to `requestVideoUploadSession`
- `frontend/src/components/VideoAnalysisDock.tsx` — Plain-language Camera Angle toggle (`Court Level` / `High Angle`) and localized structured error messages
- `frontend/vite.config.ts` — Add `server.proxy` and `preview.proxy` for `/api` → `http://127.0.0.1:8000` and ensure Workbox does not hijack `/api/*`
- `frontend/src/i18n/translations.ts` — Add plain-language 4-language (`EN`/`ID`/`MS`/`TH`) strings for `"All"` button, Camera Angle toggle, and structured video-upload errors
- `src/api/schemas.py` & `src/api/routes/video.py` — Accept optional `camera_angle` (`"court_level"` | `"high_angle"`) alongside `court_calibration_points` and forward to `process_video_session`
- `src/api/cv_worker.py` — OpenCV foot/ground-contact localization, behind-baseline low-angle perspective homography, aspect-aware (16:9 & 9:16) center-court ROI mask, observed foot-depth calibration, derived landing/stroke inference, 12–15 shot cap
- `frontend/scripts/check-bundle-budget.mjs` — `WR-01` empty-entry guard + `<link rel="modulepreload">` lazy-chunk check
- `frontend/src/components/CourtCalibrationModal.tsx` & `frontend/src/components/DrillPlanModal.tsx` — `WR-02` `max-h-full` safe-area modal card fix

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/config/policyConfig.ts`: Exports `STROKE_OPTIONS` (`0..10`), and `frontend/src/i18n/translations.ts` already provides `getLocalizedStrokeName(code, language)` for all 11 strokes across `EN`/`ID`/`MS`/`TH`.
- `frontend/src/perception/homography.ts`: Already stores and loads 4-point calibration (`loadStoredHomography()`) and implements pure DLT homography math; `src/data/homography.py` provides server-side homography reference utilities.
- `frontend/src/utils/themeTokens.ts`: Shared `getChromeTokens(theme)` tokens (`surfacePill`, `accentSolid`, `surfaceControl`, `focusRing`) ready for styling the inline shot chips and Camera Angle toggle.
- `frontend/e2e/helpers/geometry.ts`: Already enforces `>= 44px` primary touch targets, zero horizontal overflow, and zero sibling overlap across all 256 Full Cartesian states.

### Established Patterns
- `frontend/src/api/tier2Client.ts` previously conflated `isTier2Configured()` (`VITE_API_BASE_URL.length > 0`) with `navigator.onLine` inside `canAttemptNetwork()`, causing `useVideoAnalysis.ts` (`const isOffline = !canAttemptNetwork()`) to falsely report offline/Wi-Fi unavailable whenever `VITE_API_BASE_URL` was unset.
- `src/api/cv_worker.py` already uses bounded-memory disk-backed streaming (`cv2.VideoCapture` + `try/finally` unlink of `assembled_path` and `staging_dir`), so upgrading the per-frame CV logic inside `extract_timeline_from_file()` preserves the M1 8GB RAM safety guarantees.
- `frontend/src/App.tsx` keeps `PersistentMediaDockHost` lazy-loaded; adding a lightweight inline shot strip in Row 4 uses only existing `STROKE_OPTIONS` + `translations.ts` with negligible bundle impact (`<< 200 KB` gz).

### Integration Points
- `App.tsx` already holds `board.query.incoming_core_type_code`, `board.selectStroke`, `board.resetRally`, `board.setIsWheelOpen(true)`, `board.theme`, and `board.language` — the inline shot strip wires directly into `board.selectStroke(code)`.
- `VideoAnalysisDock.tsx` → `useVideoAnalysis.ts` → `tier2Client.ts` → `POST /api/v1/video/upload-session` (`src/api/routes/video.py`) → `process_video_session()` (`src/api/cv_worker.py`) forms the clean end-to-end video pipeline.

</code_context>

<specifics>
## Specific Ideas

- **Real-world footage geometry:** Match videos are commonly recorded on a smartphone mounted slightly above head height (~1.7–2.2 m on a tripod or gym fence) behind the baseline in either Landscape (16:9) or Portrait (9:16), often on wooden/concrete school courts with adjacent courts or spectators visible on the sides.
- **Root cause of net clustering:** Projecting player bounding-box centers (or uncalibrated linear Y) on head-height footage maps a standing player near the back line straight onto the net line (`y ≈ 6.7 m`); using the bottom ground-contact edge + low-angle perspective homography + observed per-half-court foot-depth span eliminates this completely.
- **One-thumb live match speed:** Most rally shots are Smash, Clear, Drop, Net, Lift/Lob, Drive, or Serve — putting those first in a smooth single-row scrollable strip lets coaches tap in < 1 second without obscuring the court.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle-*
*Context gathered: 2026-12-08*
