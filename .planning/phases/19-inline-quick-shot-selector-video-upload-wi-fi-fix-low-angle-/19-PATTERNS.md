# Phase 19: Pattern Mapping — Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection

**Mapped:** 2026-12-08
**Requirements:** `UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01`
**Sources:** `19-CONTEXT.md`, `19-RESEARCH.md`, `19-UI-SPEC.md`, and live codebase inspection.

---

## 1. File Inventory & Classification Matrix

### New Files to Create

| File | Req | Role | Data Flow | Closest Existing Analog |
|---|---|---|---|---|
| `frontend/src/components/InlineQuickShotStrip.tsx` | `UX-19-01` | Presentation + controlled selection UI (Row 4 horizontal chip track) | `App.tsx` (`selectedCode`, `theme`, `language`, `onSelect`) → renders 11 frequency-ordered stroke chips → `onSelect(code)` → `board.selectStroke` | `frontend/src/components/TopCornerControls.tsx` (pill buttons, `aria-pressed`, `getChromeTokens`) + `frontend/src/components/RadialStrokeWheel.tsx` (`STROKE_OPTIONS`, `getLocalizedStrokeName`, `code === 10` goldSoft) |
| `frontend/src/components/InlineQuickShotStrip.test.tsx` | `UX-19-01` | Vitest + Testing Library unit tests | Renders `InlineQuickShotStrip` → clicks chips, checks frequency order, `aria-pressed`, 4-language labels, and `scrollIntoView` guard | `frontend/src/components/RadialStrokeWheel.test.tsx` / `frontend/src/components/TopCornerControls.test.tsx` |
| `tests/test_cv_worker.py` | `CV-19-02` | Pytest backend CV & synthetic OpenCV video test suite | Synthesizes 16:9 & 9:16 MP4 clips via `cv2.VideoWriter` → `extract_timeline_from_file()` → asserts full-depth `[7.5..12.8]` / `[0.8..5.8]` projection, sideline ROI masking, 4-point calibration, `camera_angle`, 12–15 shot cap, and fallback | `tests/test_api.py` (video upload/status test patterns & BWF coordinate assertions) |

### Existing Files to Modify

| File | Req | Role | Data Flow | Analog / Pattern Anchor |
|---|---|---|---|---|
| `frontend/src/App.tsx` | `UX-19-01` | Main shell layout (Row 4 `court-action-strip`) | `board.query.incoming_core_type_code` & `board.selectStroke` → `<InlineQuickShotStrip />` + pinned `"All"` (`open-shot-sheet-btn`) → `board.setIsWheelOpen(true)` + pinned `Reset Rally` (`reset-rally-btn`) | Existing Row 4 (`App.tsx:172-204`) & `TopCornerControls.tsx:38-86` |
| `frontend/src/index.css` | `UX-19-01` | Global CSS utilities | Adds `.no-scrollbar` class for iOS Safari / Android Chrome horizontal chip track | Existing utility rules (`frontend/src/index.css:44-50`) |
| `frontend/src/i18n/translations.ts` | `UX-19-01`, `CV-19-01`, `CV-19-02` | 4-language (`EN`/`ID`/`MS`/`TH`) zero-jargon dictionary | Adds 10 keys (`action.allShots`, `action.openAllShotsAria`, `action.quickShotStripAria`, `video.cameraAngleLabel`, `video.angleCourtLevel`, `video.angleHighAngle`, `video.errorOffline`, `video.errorServerUnreachable`, `video.errorInvalidFile`, `video.errorProcessingFailed`) | Existing `en`/`id`/`ms`/`th` maps (`translations.ts:80-150`) |
| `frontend/vite.config.ts` | `CV-19-01` | Build, dev/preview proxy & Workbox PWA config | Proxies `/api` → `http://127.0.0.1:8000` in both `server` and `preview`; excludes `/api/*` from Workbox `navigateFallback` + adds `NetworkOnly` runtimeCaching | Existing `server` & `VitePWA({ workbox })` blocks (`vite.config.ts:40-51`) |
| `frontend/src/api/tier2Client.ts` | `CV-19-01`, `CV-19-02` | Tier-2 HTTP client & structured failure tracker | `isDeviceOffline()`, offline-only `canAttemptNetwork(baseUrl?)`, same-origin `/api` fallback when `VITE_API_BASE_URL` unset, `VideoFailureReason` + `getLastVideoFailureReason()`, `VideoCameraAngle` + `camera_angle` request field, 5s/15s timeouts | Existing `resolveBaseUrl` / `canAttemptNetwork` / `requestVideoUploadSession` (`tier2Client.ts:156-320`) |
| `frontend/src/hooks/useVideoAnalysis.ts` | `CV-19-01`, `CV-19-02` | Video upload & polling state machine hook | Subscribes to `window` `online`/`offline` events; adds `cameraAngle` state (`'court_level'` default); passes `loadStoredHomography()?.corners` + `camera_angle` to `requestVideoUploadSession`; maps `getLastVideoFailureReason()` → 4-language copy | Existing `useVideoAnalysis` (`useVideoAnalysis.ts:96-260`) + `loadStoredHomography()` (`perception/homography.ts`) |
| `frontend/src/components/VideoAnalysisDock.tsx` | `CV-19-01`, `CV-19-02` | Persistent collapsible Row 2 video dock UI | Renders 2-button `Camera Angle` segmented toggle (`Court Level` / `High Angle`) inside upload card; shows `video-offline-notice` only on true offline; displays `video-error-alert` with localized structured copy | Existing Upload Card & error alert (`VideoAnalysisDock.tsx:221-293`) + `TopCornerControls.tsx` segmented group |
| `frontend/src/components/PersistentMediaDockHost.tsx` | `CV-19-02` | Media dock host & coordinate adapter | Converts top-down `VideoTimelineEvent` Y (`[0..13.4]`, far=0, near=13.4) to bottom-up `TacticalBoard` Y (`toBoardY = COURT.lengthM - yM`) before calling `onRadarUpdate` | Existing `handleLoadTimelineEvent` (`PersistentMediaDockHost.tsx:50-64`) + `COURT.lengthM` (`utils/courtGeometry.ts`) |
| `frontend/src/components/CourtCalibrationModal.tsx` | `QA-19-01` | Modal dialog (`WR-02`) | Replaces `max-h-[92dvh]` with `max-h-full` on inner scroll card | `CourtCalibrationModal.tsx:207-213` |
| `frontend/src/components/DrillPlanModal.tsx` | `QA-19-01` | Modal dialog (`WR-02`) | Replaces `max-h-[92dvh]` with `max-h-full` on inner scroll card | `DrillPlanModal.tsx:44-50` |
| `frontend/scripts/check-bundle-budget.mjs` | `QA-19-01` | Build verification script (`WR-01`) | Fails non-zero if `entryAssets.length === 0`; checks full `html.includes(file)` to catch `<link rel="modulepreload">` leaks | `check-bundle-budget.mjs:43-63, 110-143` |
| `pyproject.toml` | `CV-19-02` | Python dependency manifest | Adds `opencv-python-headless` via `uv add opencv-python-headless` | Existing dependencies in `pyproject.toml` |
| `src/api/schemas.py` | `CV-19-02` | FastAPI Pydantic v2 request/response models | Adds `camera_angle: Literal["court_level", "high_angle"] = "court_level"` to `VideoUploadSessionRequest` (`extra="forbid"`) | `VideoUploadSessionRequest` (`src/api/schemas.py:75-96`) |
| `src/api/routes/video.py` | `CV-19-02` | FastAPI video staging & finalize routes | Stores `session["camera_angle"] = payload.camera_angle` and passes it to `process_video_session(...)` | `stage_video_upload_session` (`video.py:85-110`) & `finalize_video_upload` (`video.py:222-289`) |
| `src/api/main.py` | `CV-19-01` | FastAPI app factory & CORS config | Adds `http://127.0.0.1:5173` and `http://127.0.0.1:4173` to `DEFAULT_ALLOWED_ORIGINS` | `DEFAULT_ALLOWED_ORIGINS` (`src/api/main.py:20-23`) |
| `src/api/cv_worker.py` | `CV-19-02` | Bounded-memory OpenCV video analysis worker | Downscales to 360px wide, ~4.5 Hz scan, aspect-aware (16:9 & 9:16) low-angle/high-angle trapezoid + center-court ROI mask, 4-point DLT homography (`cv2.getPerspectiveTransform`), player foot/ground-contact (`y + h`) projection, observed per-half-court foot-depth calibration, derived shuttle landing & canonical stroke codes, 12–15 shot cap, fixed fallback template codes | Existing streaming skeleton & `try/finally` cleanup (`src/api/cv_worker.py:118-206`) |
| `frontend/e2e/helpers/geometry.ts` | `UX-19-01` | Playwright 256-state layout invariant checker | Distinguishes horizontal (`overflowX`) from vertical (`overflowY`) scroll containers so off-screen chips inside `inline-shot-strip` don't trigger false `[clip-right]` while still enforcing container bounds, vertical safe-area, `>= 44px` height, and zero sibling overlap | `findScrollContainer` & loop (`geometry.ts:103-182`) |
| `frontend/e2e/helpers/navigation.ts` | `UX-19-01` | Playwright surface navigation helper | Changes `shot-selector` trigger from `court-action-strip button:first` to `page.getByTestId('open-shot-sheet-btn').click()` | `openSurface` (`navigation.ts:70-74`) |
| `frontend/e2e/helpers/safeArea.ts` | `QA-19-01` | Playwright safe-area emulation helper (`IN-01`, optional) | Emits top/bottom CSS fallback rules only when respective inset `> 0` | `verifyOrFallbackSafeArea` (`safeArea.ts:78-106`) |
| `frontend/src/App.test.tsx`, `tier2Client.test.ts`, `useVideoAnalysis.test.ts`, `VideoAnalysisDock.test.tsx`, `PersistentMediaDockHost.test.tsx`, `tests/test_api.py` | All | Existing unit & integration test suites | Updated assertions for Row 4 inline strip, same-origin `/api` + structured errors, Y-axis flip, and `camera_angle` | Existing test structures in each file |

---

## 2. Concrete Codebase Patterns & Excerpts

### Pattern A: Pill & Segmented Control Styling (`TopCornerControls.tsx` + `RadialStrokeWheel.tsx` + `themeTokens.ts`)

Use `getChromeTokens(theme)` for all Green/Dark surface, border, accent, and focus-ring classes — never hardcode theme-specific Tailwind colors inline.

- **Reference (`frontend/src/components/TopCornerControls.tsx:40-66`):**
  ```tsx
  <div
    role="group"
    aria-label={t('header.playstyleGroupAria', language)}
    className={`inline-flex min-w-0 min-h-[48px] items-center gap-1 rounded-full border p-1 shadow-sm backdrop-blur ${chrome.surfacePill}`}
  >
    {PERSONAS.map((item) => {
      const isSelected = persona === item;
      return (
        <button
          key={item}
          type="button"
          data-testid={`persona-pill-${item}`}
          aria-pressed={isSelected}
          onClick={() => onSelectPersona(item)}
          className={`min-h-[40px] whitespace-nowrap rounded-full px-2 sm:px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
            isSelected ? chrome.accentSolid : ...
          }`}
        >
  ```
- **Reference (`frontend/src/components/RadialStrokeWheel.tsx:96-127`):**
  - Localized stroke labels come exclusively from `getLocalizedStrokeName(code, language)` (from `../i18n/translations`).
  - Active button state: `border-transparent ${chrome.accentSolid}`.
  - Inactive button state: `${chrome.surfacePill} ${actionPillHover}` (for Row 4 chips) or `${chrome.surfaceControl}` (for `VideoAnalysisDock` Camera Angle toggle).
  - Serve Start (`code === 10`) inactive state optionally uses `chrome.goldSoft`.
- **Target application (`InlineQuickShotStrip.tsx` & `App.tsx` Row 4):**
  - Row 4 outer container (`App.tsx:173-176`): `shrink-0 z-20 flex w-full items-center gap-2 px-3 pb-1` (height-neutral `56px` total: `44px` chip + `8px` `py-1` + `4px` `pb-1`).
  - Track: `data-testid="inline-shot-strip"`, `role="group"`, `className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar py-1"`.
  - Chips (`0, 2, 1, 4, 5, 3, 10, 6, 7, 8, 9`): `min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-semibold shadow-sm transition`, `data-testid={`inline-shot-chip-${code}`}`, `aria-pressed={isSelected}`.
  - Auto-scroll active chip on `selectedCode` change via `Record<number, HTMLButtonElement | null>` ref map, guarded with `if (typeof activeEl?.scrollIntoView === 'function')` for jsdom safety.
  - Pinned `"All"` button: `data-testid="open-shot-sheet-btn"`, `min-h-[44px] min-w-[44px] shrink-0`, `LayoutGrid` icon + `{t('action.allShots', language)}`.
  - Pinned `Reset Rally` button: `data-testid="reset-rally-btn"`, `min-h-[44px] min-w-[44px] shrink-0`, `RotateCcw` icon + `<span className="hidden sm:inline">`.

---

### Pattern B: Tier-2 API Client, Same-Origin Proxy & Structured Errors (`tier2Client.ts` + `useVideoAnalysis.ts` + `vite.config.ts`)

- **Current bug (`frontend/src/api/tier2Client.ts:156-176`):**
  ```ts
  function resolveBaseUrl(baseUrl?: string): string {
    const raw =
      baseUrl !== undefined
        ? baseUrl
        : (import.meta.env.VITE_API_BASE_URL ?? '');
    return raw.trim().replace(/\/+$/, '');
  }

  export function isTier2Configured(baseUrl?: string): boolean {
    return resolveBaseUrl(baseUrl).length > 0;
  }

  export function canAttemptNetwork(baseUrl?: string): boolean {
    if (!isTier2Configured(baseUrl)) {
      return false; // <-- BUG: blocks same-origin /api when VITE_API_BASE_URL is unset
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return false;
    }
    return true;
  }
  ```
- **Target pattern (`tier2Client.ts`):**
  1. Export `isDeviceOffline(): boolean` checking `typeof navigator !== 'undefined' && navigator.onLine === false`.
  2. `canAttemptNetwork(baseUrl?: string)`:
     - Return `false` if `isDeviceOffline()`.
     - Return `false` if `baseUrl !== undefined && baseUrl.trim().length === 0` (preserves unit-test explicit empty-string disable contract in `tier2Client.test.ts`).
     - Otherwise return `true` (allowing same-origin relative `/api/v1/...` when `baseUrl === undefined` and `VITE_API_BASE_URL` is unset).
  3. Export `type VideoFailureReason = 'offline' | 'server_unreachable' | 'invalid_file' | 'processing_failed'`, module-level `lastVideoFailureReason`, and `getLastVideoFailureReason()` — keeping existing nullable Promise return types intact for `vi.spyOn` compatibility.
  4. Map failures consistently:
     - `isDeviceOffline()` → `'offline'`
     - size guard or HTTP `400`/`413`/`415`/`422` → `'invalid_file'`
     - `fetch` throws (`TypeError`/`AbortError`/`TimeoutError`) or HTTP `404`/`502`/`503`/`504` → `'server_unreachable'`
     - HTTP `500` or `status === 'failed'` → `'processing_failed'`
  5. Export `type VideoCameraAngle = 'court_level' | 'high_angle'` and add optional `camera_angle?: VideoCameraAngle` to `VideoUploadSessionRequest`.
- **Target pattern (`useVideoAnalysis.ts`):**
  - Track reactive `online`/`offline` via `window.addEventListener('online' | 'offline', ...)` combined with `!canAttemptNetwork()`.
  - Add `const [cameraAngle, setCameraAngle] = useState<VideoCameraAngle>('court_level')` and expose `{ cameraAngle, setCameraAngle }`.
  - Read `loadStoredHomography()` on upload; if `stored?.corners.length === 4`, pass `court_calibration_points: stored.corners.map((pt) => [pt.x, pt.y] as [number, number])` alongside `camera_angle: cameraAngle`.
  - Map `getLastVideoFailureReason()` to `t('video.errorOffline' | 'video.errorServerUnreachable' | 'video.errorInvalidFile' | 'video.errorProcessingFailed', language)`.
- **Target pattern (`frontend/vite.config.ts:40-51`):**
  - Add `proxy: { '/api': { target: process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000', changeOrigin: true } }` to both `server` and `preview`.
  - Add `navigateFallbackDenylist: [/^\/api\//]` and `runtimeCaching: [{ urlPattern: /^\/api\/.*$/i, handler: 'NetworkOnly' }]` inside `VitePWA({ workbox: { ... } })`.

---

### Pattern C: Top-Down Video Y → Bottom-Up Tactical Board Y (`PersistentMediaDockHost.tsx`)

- **Current bug (`frontend/src/components/PersistentMediaDockHost.tsx:50-64`):**
  ```tsx
  const handleLoadTimelineEvent = useCallback(
    (event: VideoTimelineEvent) => {
      onRadarUpdate({
        playerX: event.player_x_m,
        playerY: event.player_y_m,         // <-- top-down [6.7..13.4] passed to bottom-up near [-1..6.6] -> clamps to 6.60!
        shuttleX: event.incoming_landing_x_m,
        shuttleY: event.incoming_landing_y_m,
        opponentX: event.opponent_x_m,
        opponentY: event.opponent_y_m,     // <-- top-down [0..6.7] passed to bottom-up far [6.8..14.4] -> clamps to 6.80!
        incomingStrokeCode: event.incoming_core_type_code,
        ballRound: event.ball_round,
      });
    },
    [onRadarUpdate]
  );
  ```
- **Target pattern:**
  Import `COURT` from `../utils/courtGeometry` (`COURT.lengthM = 13.4`) and convert:
  ```tsx
  const toBoardY = (yM: number) => Number((COURT.lengthM - yM).toFixed(2));
  ```
  Apply `toBoardY` to `playerY`, `shuttleY`, and `opponentY`. Update `PersistentMediaDockHost.test.tsx:167-178` to assert the converted coordinates (`playerY = 3.6`, `opponentY = 9.8`, `shuttleY = 4.65` for `SAMPLE_MATCH_TIMELINE[0]`).

---

### Pattern D: FastAPI Schema + Route + Bounded-Memory CV Worker (`schemas.py`, `routes/video.py`, `cv_worker.py`)

- **Strict Pydantic schema (`src/api/schemas.py:75-82`):**
  `VideoUploadSessionRequest` uses `model_config = ConfigDict(extra="forbid", allow_inf_nan=False)`. Add:
  ```python
  camera_angle: Literal["court_level", "high_angle"] = "court_level"
  ```
- **Route forwarding (`src/api/routes/video.py:95-110, 241-289`):**
  - In `stage_video_upload_session`: store `"camera_angle": payload.camera_angle` in `VIDEO_SESSIONS[session_id]`.
  - In `finalize_video_upload`: read `camera_angle = str(session.get("camera_angle", "court_level"))` under `VIDEO_SESSIONS_LOCK` and pass as the 7th argument to `background_tasks.add_task(process_video_session, ..., calibration_points, camera_angle)`.
- **Bounded-memory OpenCV worker (`src/api/cv_worker.py:118-206`):**
  - Preserve the exact `try / finally` disk-cleanup guarantee (`Path(assembled_path).unlink(missing_ok=True)` and `shutil.rmtree(staging_dir, ignore_errors=True)`).
  - Downscale every sampled frame immediately to `target_w = 360`, scan at `~4.5 Hz` (`_MAX_FRAMES_TO_SCAN = 1_800`, `_MAX_SHOTS = 14`, min spacing `0.35 s`).
  - Use aspect-aware (`aspect >= 1.1` vs `< 1.1`) default trapezoid for `court_level` vs `high_angle`, plus center-court ROI polygon mask (`cv2.fillPoly`) suppressing adjacent courts/spectators.
  - Project player foreground contour **bottom ground-contact foot point** `(x + w/2, y + h)` via `cv2.getPerspectiveTransform` (`H`) into top-down court space `[0, 5.18] × [0, 13.40]`.
  - Split near/far candidates across projected net pixel line `v_net` (`H^{-1}` of `(2.59, 6.70)`).
  - Apply bounded per-half-court observed foot-depth calibration when no explicit 4-point calibration was provided (`p10..p90` mapped onto realistic singles movement spans `[7.6, 12.2]` near / `[1.2, 5.8]` far).
  - Derive shuttle landing `(lx, ly)` + `incoming_landing_zone` + canonical `policy_config.json` `incoming_core_type_code` (`0=smash`, `1=drop`, `2=clear`, `3=drive`, `4=net shot`, `5=lob`, `6=push/rush`, `7=defensive shot`, `10=serve start`), and fix `_RALLY_TEMPLATES` codes in `_streaming_python_fallback`.

---

### Pattern E: Phase 18 Review Fixes (`QA-19-01`) & Playwright Geometry Helpers

- **`WR-01` (`frontend/scripts/check-bundle-budget.mjs:46-64, 110-143`):**
  - Right after collecting `entryAssets`, guard `if (entryAssets.length === 0)` → `console.error(...)` + `process.exit(1)`.
  - In `lazyChecks` and secondary lazy isolation check, test `html.includes(file)` / `html.includes('PersistentMediaDockHost')` / `html.includes('vision_bundle')` so `<link rel="modulepreload">` leaks are caught.
- **`WR-02` (`CourtCalibrationModal.tsx:211` & `DrillPlanModal.tsx:48`):**
  - Change `max-h-[92dvh]` → `max-h-full` on the inner scrollable card (outer backdrop already has `pt-[max(...,env(safe-area-inset-top))] pb-[max(...,env(safe-area-inset-bottom))]`).
- **Playwright `overflowX` scroll-container awareness (`frontend/e2e/helpers/geometry.ts:103-182`):**
  - Extend `findScrollContainer` to return `{ el, axis: 'x' | 'y' } | null` (checking `overflowX === 'auto' || overflowX === 'scroll'` as well as `overflowY`).
  - For `axis === 'x'` containers (`inline-shot-strip`): verify container fits in `[0, vw]` and `[safeTop, vh - safeBottom]`, verify every child meets vertical safe-area bounds + `>= 44px` height + zero sibling overlap, and skip `[scroll-child-clip-x]` on horizontally scrolled chips (page-level `scrollWidth <= vw + 1` still enforced globally).
- **Playwright sheet trigger (`frontend/e2e/helpers/navigation.ts:70-74`):**
  - Replace `page.locator('[data-testid="court-action-strip"] button').first().click()` with `page.getByTestId('open-shot-sheet-btn').click()`.
- **`IN-01` optional polish (`frontend/e2e/helpers/safeArea.ts:96-105`):**
  - Build fallback CSS array conditionally: push `[class*="safe-area-inset-top"]` only if `insets.top > 0`, and `[class*="safe-area-inset-bottom"]` only if `insets.bottom > 0`.

---

## 3. Shared Guardrails & Verification Checklist

1. **Zero Jargon:** All 10 new `translations.ts` strings (`EN`/`ID`/`MS`/`TH`) must contain zero banned terms (`FastAPI`, `HTTP`, `502`, `CORS`, `Tier-2`, `API`, `localhost`, `DLT`, `homography`, `PII`, `TTS`, `(v2 Preview)`). Verified by `frontend/e2e/jargon-guardrail.spec.ts`.
2. **Main-Shell Bundle Budget:** Keep `<= 200 KB` gz entry total and strict lazy isolation of `PersistentMediaDockHost` & `vision_bundle`. Verified by `cd frontend && npm run build && node scripts/check-bundle-budget.mjs --strict`.
3. **256-State Full Cartesian Geometry:** Zero page-level horizontal overflow, zero vertical clipping, zero sibling overlap, `>= 44px` primary touch targets across all viewports/themes/languages/surfaces. Verified by `cd frontend && npm run test:e2e`.
4. **M1 8GB RAM Safety:** OpenCV worker downscales to 360px wide, caps scan at 1,800 frames (~60s @ 30fps), keeps only O(1) frame buffers in memory, and always unlinks staged/assembled files in `finally`. Verified by `uv run pytest -v`.
