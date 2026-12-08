# Phase 19: Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection — Research

**Researched:** 2026-12-08
**Status:** Ready for planning
**Requirements:** `UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01`

---

## 1. Executive Summary & Critical Discoveries

Deep codebase inspection surfaced **four critical root causes and integration traps** that directly shape Phase 19 planning:

1. **Root Cause of Net Clustering (`CV-19-02` — TWO compounding bugs!):**
   - **Frontend Y-axis inversion bug in `PersistentMediaDockHost.tsx:50-63`:** `VideoTimelineEvent` (`src/api/schemas.py:126-131` and `SAMPLE_MATCH_TIMELINE` in `tier2Client.ts:95-152`) uses a **top-down** Y convention (`opponent_y_m ∈ [0.0, 6.7]`, `player_y_m ∈ [6.7, 13.4]`, `incoming_landing_y_m ∈ [6.7, 13.4]`), whereas `courtGeometry.ts:61-84` (`clampToHalfCourt`) and `useTacticalBoard.ts:285-307` use a **bottom-up** Y convention (`near/player ∈ [-1.0, 6.60]`, `far/opponent ∈ [6.80, 14.40]`). Passing `event.player_y_m` (e.g. `9.8`) straight into `clampToHalfCourt(..., 'near')` clamps it to **`6.60 m`** (at the net), and passing `event.opponent_y_m` (e.g. `3.6`) into `clampToHalfCourt(..., 'far')` clamps it to **`6.80 m`** (at the net)! Flipping `y_board = 13.4 - y_video` inside `PersistentMediaDockHost.tsx` fixes the coordinate-system mismatch for both real CV events and `SAMPLE_MATCH_TIMELINE` without breaking the backend Pydantic contract.
   - **Missing `opencv-python-headless` + uncalibrated CV worker (`src/api/cv_worker.py` & `pyproject.toml`):** `cv2` is **not installed** in the `uv` environment (`ModuleNotFoundError: No module named 'cv2'`), so `cv_worker.py` was silently falling back to `_streaming_python_fallback()` with fixed templates (which also had wrong stroke codes: `3` labeled `# Drop` instead of `1`, and `6` labeled `# Smash` instead of `0`). Installing `opencv-python-headless` via `uv add opencv-python-headless` and implementing genuine foot/ground-contact localization + low-angle 4-point DLT homography + observed per-half-court foot-depth calibration resolves the server-side projection end-to-end.

2. **Root Cause of False Wi-Fi/Offline Errors (`CV-19-01`):**
   - `frontend/src/api/tier2Client.ts:164-176` makes `canAttemptNetwork()` return `false` whenever `VITE_API_BASE_URL` is unset (`isTier2Configured()` returns `false`). `useVideoAnalysis.ts:144` sets `const isOffline = !canAttemptNetwork()`, which disables the Analyze button and shows the offline/Wi-Fi notice even when the device is online and FastAPI is running on localhost/LAN.
   - `frontend/vite.config.ts` has **no** `server.proxy`, **no** `preview.proxy`, and **no** Workbox `/api/*` exclusion (`navigateFallbackDenylist` / `NetworkOnly`), so same-origin `/api/v1/*` calls would 404 or be hijacked by the Service Worker.

3. **Playwright 256-State Geometry & Navigation Traps (`UX-19-01`):**
   - `frontend/e2e/helpers/geometry.ts:103-113` (`findScrollContainer`) only checks `overflowY === 'auto' | 'scroll'`, NOT `overflowX === 'auto' | 'scroll'`. Adding an `overflow-x-auto` inline shot strip in Row 4 without updating `geometry.ts` will cause false `[clip-right]` failures on off-screen chips.
   - `frontend/e2e/helpers/navigation.ts:70-74` opens `RadialStrokeWheel` via `page.locator('[data-testid="court-action-strip"] button').first().click()`. Once inline stroke chips precede the `"All"` button, `.first()` will click `Smash` instead of opening `RadialStrokeWheel`. `navigation.ts` must target a dedicated `data-testid="open-shot-sheet-btn"` on the `"All"` button.

4. **Phase 18 Review Fixes (`QA-19-01`):**
   - `WR-01` (`frontend/scripts/check-bundle-budget.mjs`): Add `entryAssets.length === 0` non-zero exit guard and check full `html.includes(file)` (catching `<link rel="modulepreload">` leaks).
   - `WR-02` (`CourtCalibrationModal.tsx:211` & `DrillPlanModal.tsx:48`): Replace `max-h-[92dvh]` with `max-h-full`.
   - `IN-01` (`frontend/e2e/helpers/safeArea.ts:96-105`): Optional polish to emit top/bottom fallback rules only when the respective inset `> 0`.

---

## 2. Detailed Research by Requirement

### 2.1 `UX-19-01`: Inline Quick Shot Selector (Row 4)

#### Exact Integration Points
- **`frontend/src/App.tsx:172-204` (`data-testid="court-action-strip"`):**
  - Currently renders a full-width `Change Shot · {activeStrokeLabel}` button (`min-h-[48px]`) + `Reset Rally` button (`min-h-[48px] min-w-[48px]`).
  - Has direct access to `board.query.incoming_core_type_code`, `board.selectStroke`, `board.resetRally`, `board.setIsWheelOpen(true)`, `board.theme`, `board.language`, and `chrome = getChromeTokens(board.theme)`.
- **`frontend/src/config/policyConfig.ts:36-44`:**
  - Exports `STROKE_OPTIONS` (`0..10`), sourced from `models/onnx/policy_config.json`:
    - `0`: `smash`, `1`: `drop`, `2`: `clear`, `3`: `drive`, `4`: `net shot`, `5`: `lob`, `6`: `push/rush`, `7`: `defensive shot`, `8`: `short service`, `9`: `long service`, `10`: `serve start`.
- **`frontend/src/i18n/translations.ts`:**
  - `getLocalizedStrokeName(code, language)` already localizes all 11 strokes across `EN`, `ID`, `MS`, `TH`.
  - Needs new plain-language keys for the `"All"` sheet button and inline strip ARIA label across `EN`/`ID`/`MS`/`TH`:
    - `action.allShots`: `EN: "All"`, `ID: "Semua"`, `MS: "Semua"`, `TH: "ทั้งหมด"`
    - `action.openAllShotsAria`: `EN: "Open all incoming shots"`, `ID: "Buka semua pilihan pukulan datang"`, `MS: "Buka semua pilihan pukulan datang"`, `TH: "เปิดรายการลูกที่ตีมาทั้งหมด"`
    - `action.quickShotStripAria`: `EN: "Quick incoming shot selector"`, `ID: "Pemilih cepat pukulan datang"`, `MS: "Pemilih pantas pukulan datang"`, `TH: "เลือกประเภทลูกที่ตีมาอย่างรวดเร็ว"`
- **`frontend/src/utils/themeTokens.ts`:**
  - Active chip: `border-transparent ${chrome.accentSolid}` (`bg-emerald-700 text-white` in Green, `bg-emerald-600 text-white` in Dark).
  - Inactive chip: `${chrome.surfacePill} ${actionPillHover}` (`border-stone-300/90 bg-stone-50/95 text-slate-900` in Green, `border-slate-700/80 bg-slate-900/95 text-slate-100` in Dark).
  - Serve Start (`code === 10`) when inactive: optionally `${chrome.goldSoft}` or standard `${chrome.surfacePill}` (matching `RadialStrokeWheel.tsx:120-124`).
- **`frontend/src/index.css`:**
  - Add a tiny `.no-scrollbar` utility (`scrollbar-width: none; -ms-overflow-style: none;` and `::-webkit-scrollbar { display: none; }`) so the horizontal strip looks crisp on iOS Safari and Android Chrome.

#### Locked Design Details (D-01 through D-04)
- **Live-match frequency order (D-03):**
  ```ts
  export const QUICK_SHOT_ORDER: readonly number[] = [
    0,  // Smash
    2,  // Clear
    1,  // Drop
    4,  // Net Shot
    5,  // Lob / Lift
    3,  // Drive
    10, // Serve Start
    6,  // Push / Rush
    7,  // Defensive Shot
    8,  // Short Service
    9,  // Long Service
  ];
  ```
- **Component structure (`InlineQuickShotStrip` in `frontend/src/components/InlineQuickShotStrip.tsx` or inline in `App.tsx`):**
  - Extracting a small, zero-dependency `InlineQuickShotStrip.tsx` (~80 LOC) keeps `App.tsx` clean and makes unit testing trivial (negligible bundle impact: ~0.6 KB gz).
  - Outer Row 4 container (`data-testid="court-action-strip"`): `shrink-0 z-20 flex w-full items-center gap-1.5 px-3 pb-2`.
  - Scrollable track (`data-testid="inline-shot-strip"`, `role="group"`, `aria-label={t('action.quickShotStripAria', language)}`):
    - `flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5`
    - Each chip (`data-testid={`inline-shot-chip-${code}`}`, `aria-pressed={isSelected}`):
      - `min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-semibold shadow-sm transition focus:outline-none focus-visible:ring-2`
    - **Auto-scroll active chip into view (D-03):** Store a `Record<number, HTMLButtonElement | null>` ref map; in a `useEffect([selectedCode])`, call `activeEl?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' })` (guarding `typeof activeEl?.scrollIntoView === 'function'` for jsdom safety).
  - Pinned `"All"` button (`data-testid="open-shot-sheet-btn"`, `aria-label={t('action.openAllShotsAria', language)}`):
    - `flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold shadow-sm backdrop-blur transition` with `LayoutGrid` icon (`lucide-react`) + `<span>{t('action.allShots', language)}</span>`.
  - Pinned `Reset Rally` button (`data-testid="reset-rally-btn"`, `aria-label={t('action.resetRally', language)}`):
    - `flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold shadow-sm backdrop-blur transition`.
  - **Height neutrality:** Previous Row 4 was `min-h-[48px] + pb-2` (~56px); new Row 4 with `min-h-[44px]` chips + `py-0.5` + `pb-2` is ~54–56px, taking **zero** vertical height away from Row 3 (`CourtCanvas`).

#### Playwright Geometry & Navigation Updates Required
- **`frontend/e2e/helpers/geometry.ts`:**
  - Differentiate vertical scroll containers (`overflowY === 'auto' | 'scroll'`) from horizontal scroll containers (`overflowX === 'auto' | 'scroll'`).
  - For a horizontal scroll container (e.g. `inline-shot-strip`):
    1. Assert container itself fits inside `[0, vw]` and `[safeTop, vh - safeBottom]`.
    2. Assert every child chip stays vertically within `[safeTop, vh - safeBottom]` and meets `>= 44px` (`43.5px`) touch-target height.
    3. Assert zero sibling overlap (`overlapX > 1 && overlapY > 1`) among chips inside the strip.
    4. Do NOT flag off-screen chips inside the horizontal scroll track as `[clip-right]` or `[clip-left]`, because `document.documentElement.scrollWidth <= vw + 1` already enforces zero page-level horizontal overflow!
- **`frontend/e2e/helpers/navigation.ts:70-74`:**
  - Change `case 'shot-selector':` from `page.locator('[data-testid="court-action-strip"] button').first().click()` to `page.getByTestId('open-shot-sheet-btn').click()`.
- **`frontend/src/App.test.tsx`:**
  - Update the 4 tests that previously queried `getByRole('button', { name: /change shot/i })` inside `court-action-strip` to verify the inline shot strip, one-tap selection updating `incoming-shot-label` directly, and `open-shot-sheet-btn` opening `RadialStrokeWheel`.

---

### 2.2 `CV-19-01`: Video Upload Wi-Fi Fix & Vite/Workbox Proxy

#### Exact Root Cause
- `frontend/src/api/tier2Client.ts:156-176`:
  ```ts
  export function isTier2Configured(baseUrl?: string): boolean {
    return resolveBaseUrl(baseUrl).length > 0;
  }
  export function canAttemptNetwork(baseUrl?: string): boolean {
    if (!isTier2Configured(baseUrl)) return false; // <-- BUG: blocks same-origin /api when VITE_API_BASE_URL unset
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    return true;
  }
  ```
- `frontend/src/hooks/useVideoAnalysis.ts:144`:
  ```ts
  const isOffline = !canAttemptNetwork(); // <-- Falsely true whenever VITE_API_BASE_URL is unset!
  ```
- `frontend/src/components/VideoAnalysisDock.tsx:222,263`:
  - Renders `video-offline-notice` ("Online video analysis is unavailable offline...") and disables the Analyze button whenever `analysis.isOffline` is `true`.

#### Technical Design (D-05 through D-07)
1. **Vite Dev & Preview Proxy + Workbox Exclusion (`frontend/vite.config.ts`):**
   - Add proxy to both `server` and `preview`:
     ```ts
     const apiProxy = {
       '/api': {
         target: process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000',
         changeOrigin: true,
       },
     };
     ```
     Attach `proxy: apiProxy` to both `server: { fs: { allow: ['..'] }, proxy: apiProxy }` and `preview: { proxy: apiProxy }`.
   - Update `VitePWA({ workbox: { ... } })`:
     ```ts
     workbox: {
       maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
       globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,mjs,onnx,json}'],
       globIgnores: ['**/ort-wasm-simd-threaded.jsep-*.wasm'],
       navigateFallbackDenylist: [/^\/api\//],
       runtimeCaching: [
         {
           urlPattern: /^\/api\/.*$/i,
           handler: 'NetworkOnly',
         },
       ],
     }
     ```
     This guarantees the Service Worker **never** caches `/api/*` responses and **never** falls back to `index.html` on API requests (preventing JSON parse failures).
   - Note on `src/api/main.py`: Same-origin requests proxied through Vite do not even trigger CORS preflights; for direct LAN/cross-origin `VITE_API_BASE_URL` usage, `DEFAULT_ALLOWED_ORIGINS` already allows `http://localhost:5173`, `http://localhost:4173` and `ALLOWED_ORIGINS` env var adds custom origins (adding `http://127.0.0.1:5173` and `http://127.0.0.1:4173` to `DEFAULT_ALLOWED_ORIGINS` is also safe and helpful for loopback Playwright/local dev).

2. **Smart Base URL Resolution & Offline Separation (`frontend/src/api/tier2Client.ts`):**
   - Export `isDeviceOffline(): boolean`:
     ```ts
     export function isDeviceOffline(): boolean {
       return typeof navigator !== 'undefined' && navigator.onLine === false;
     }
     ```
   - Update `canAttemptNetwork(baseUrl?: string): boolean`:
     - If `isDeviceOffline()` → `false`.
     - If `baseUrl !== undefined && baseUrl.trim().length === 0` → `false` (explicit empty-string override used in unit tests `tier2Client.test.ts:69,70,78,243` to disable network calls).
     - Otherwise → `true` (when `baseUrl === undefined`, uses `VITE_API_BASE_URL` if set, or same-origin `''` → `/api/v1/...`).
   - Keep `isTier2Configured(baseUrl?: string)` accurate: returns `true` when `baseUrl === undefined` (same-origin `/api` fallback available) OR `resolveBaseUrl(baseUrl).length > 0`; returns `false` only if an explicit empty string `''` is passed.
   - **Structured Failure Taxonomy (D-07):**
     ```ts
     export type VideoFailureReason =
       | 'offline'
       | 'server_unreachable'
       | 'invalid_file'
       | 'processing_failed';
     ```
     - Track `lastVideoFailureReason: VideoFailureReason | null` inside `tier2Client.ts` with exported `getLastVideoFailureReason()` (reset at the start of each video API call):
       - Client-side size check failed or HTTP `400`/`413`/`415`/`422` → `'invalid_file'`
       - `isDeviceOffline()` → `'offline'`
       - Network error (`fetch` throws `TypeError`/`TimeoutError`/`AbortError`), proxy `502`/`503`/`504`, or `404` when backend is not running on static host → `'server_unreachable'`
       - HTTP `500` or `statusRes.status === 'failed'` → `'processing_failed'`
     - Keeping existing function return types (`Promise<VideoUploadSessionResponse | null>`, etc.) preserves 100% compatibility with all existing `vi.spyOn(tier2Client, ...)` tests in `useVideoAnalysis.test.ts` and `VideoAnalysisDock.test.tsx`, while allowing `useVideoAnalysis.ts` to read `getLastVideoFailureReason()` and map it to exact plain-language 4-language error copy!
   - **Timeouts:** Increase `requestVideoUploadSession` timeout from `3000ms` to `5000ms` and `uploadVideoChunk` from `10000ms` to `15000ms` so slower rural Wi-Fi/LAN uploads don't prematurely time out.
   - **Check `useTacticalBoard.ts` side-effect:** `useTacticalBoard` calls `checkLatestModel()` on mount. Previously `checkLatestModel()` returned `null` immediately when `VITE_API_BASE_URL` was unset; now it will attempt `GET /api/v1/model/latest` once with a 2.5s timeout and silently return `null` on failure (existing `try/catch` already handles non-OK and network errors without logging or throwing). In Playwright tests (`vite preview` without FastAPI running), `GET /api/v1/model/latest` will quickly return 502/500 from proxy and resolve to `null` with zero UI impact.

3. **Reactive Online/Offline State & Plain-Language Error Mapping (`frontend/src/hooks/useVideoAnalysis.ts` + `translations.ts`):**
   - Subscribe to `window` `'online'` and `'offline'` events in `useVideoAnalysis` so `isOffline` reacts live when the user toggles Wi-Fi/airplane mode (while still checking `!canAttemptNetwork()` so existing `vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(false)` tests keep passing!).
   - Map each `VideoFailureReason` to a dedicated 4-language (`EN`/`ID`/`MS`/`TH`) key in `translations.ts` (zero technical jargon — NO `FastAPI`, `HTTP`, `502`, `CORS`, `Tier-2`, `API`, `localhost`):
     - `video.errorOffline`: *"You are offline. Reconnect to Wi-Fi or mobile data, or use \"Try Offline Sample Rally\" below."*
     - `video.errorServerUnreachable`: *"The video analysis service is not reachable right now. Make sure the coaching server is running on your network, or use \"Try Offline Sample Rally\" below."*
     - `video.errorInvalidFile`: *"Please choose an MP4 or MOV video under 50 MB."* (Preserves `/MP4 or MOV/i` and `/50 MB/i` assertions in `useVideoAnalysis.test.ts:26,36`!)
     - `video.errorProcessingFailed`: *"We could not read rally shots from this clip. Try a shorter MP4 or MOV clip, or use \"Try Offline Sample Rally\" below."*

---

### 2.3 `CV-19-02`: Low-Angle / Head-Height CV Projection & Full-Depth Fix

#### Exact Integration Points & Schema Contracts
1. **Frontend → Backend payload (`VideoUploadSessionRequest`):**
   - `frontend/src/perception/homography.ts:20-25, 299-365`:
     - `loadStoredHomography()` returns `StoredHomography | null`, where `stored.corners` is `[Point2D, Point2D, Point2D, Point2D]` (clockwise: Far-Left, Far-Right, Near-Right, Near-Left).
     - Convert to backend schema format `Array<[number, number]>`:
       ```ts
       const stored = loadStoredHomography();
       const courtCalibrationPoints: Array<[number, number]> | undefined =
         stored?.corners.length === 4
           ? stored.corners.map((pt) => [pt.x, pt.y] as [number, number])
           : undefined;
       ```
     - **Important:** `CourtCalibrationModal` stores `corners` in canvas/image pixel coordinates (e.g. `[0..640, 0..360]` or photo pixel space). When passed to `cv_worker.py`, if the uploaded video has a different resolution than the calibration image, `cv_worker.py` must validate whether `calibration_points` fall plausibly inside the video frame bounds (and rescale or fall back cleanly if out of bounds or degenerate).
   - **New `camera_angle` field (D-09):**
     - `VideoCameraAngle = 'court_level' | 'high_angle'` (default `'court_level'`).
     - Add `camera_angle?: VideoCameraAngle` to `VideoUploadSessionRequest` in `frontend/src/api/tier2Client.ts`.
     - Add `camera_angle: Literal["court_level", "high_angle"] = "court_level"` to `VideoUploadSessionRequest` in `src/api/schemas.py` (`extra="forbid"` is set, so it MUST be declared on the Pydantic model).
     - Store `session["camera_angle"] = payload.camera_angle` in `src/api/routes/video.py` and forward it to `process_video_session(..., calibration_points, camera_angle)`.
   - **UI Toggle in `VideoAnalysisDock.tsx` (D-09):**
     - Compact 2-button segmented control (`data-testid="video-camera-angle-toggle"`, buttons `data-testid="camera-angle-court-level"` and `data-testid="camera-angle-high-angle"`, `min-h-[44px]`) localized in `EN`/`ID`/`MS`/`TH`:
       - `video.cameraAngleLabel`: `EN: "Camera Angle"`, `ID: "Sudut Kamera"`, `MS: "Sudut Kamera"`, `TH: "มุมกล้อง"`
       - `video.angleCourtLevel`: `EN: "Court Level"`, `ID: "Setinggi Lapangan"`, `MS: "Aras Gelanggang"`, `TH: "ระดับสนาม"`
       - `video.angleHighAngle`: `EN: "High Angle"`, `ID: "Sudut Tinggi"`, `MS: "Sudut Tinggi"`, `TH: "มุมสูง"`
     - Zero banned jargon words (`DLT`, `homography`, `Tier-2`, etc.).

2. **Frontend Coordinate Flip Fix (`PersistentMediaDockHost.tsx:50-63`):**
   - `VideoTimelineEvent` (`src/api/schemas.py:126-132`):
     - `player_y_m ∈ [6.7, 13.4]` (near court, where `13.4` = near baseline, `6.7` = net)
     - `opponent_y_m ∈ [0.0, 6.7]` (far court, where `0.0` = far baseline, `6.7` = net)
     - `incoming_landing_y_m ∈ [6.7, 13.4]` (near court landing)
   - `TacticalBoard` (`courtGeometry.ts:61-84`, `useTacticalBoard.ts:285-320`):
     - `near` (`player_y_m`, `incoming_landing_y_m`) ∈ `[-1.0, 6.60]` (`0.0` = near baseline, `6.7` = net)
     - `far` (`opponent_y_m`) ∈ `[6.80, 14.40]` (`6.7` = net, `13.4` = far baseline)
   - In `PersistentMediaDockHost.tsx`:
     ```ts
     // VideoTimelineEvent uses top-down Y (0 = far baseline, 6.7 = net, 13.4 = near baseline).
     // TacticalBoard uses bottom-up Y (0 = near baseline, 6.7 = net, 13.4 = far baseline).
     const toBoardY = (yM: number) => Number((COURT.lengthM - yM).toFixed(2));
     ```
     Map `playerY: toBoardY(event.player_y_m)`, `opponentY: toBoardY(event.opponent_y_m)`, `shuttleY: toBoardY(event.incoming_landing_y_m)`.
   - Update `PersistentMediaDockHost.test.tsx:167-178` to assert the flipped coordinates (`playerY = 3.6`, `opponentY = 9.8`, `shuttleY = 4.65` for `SAMPLE_MATCH_TIMELINE[0]`).

3. **Server-Side Low-Angle OpenCV Pipeline (`src/api/cv_worker.py`):**
   - **Dependency:** Add `opencv-python-headless>=4.10.0` to `pyproject.toml` via `uv add opencv-python-headless`.
   - **Bounded M1 8GB RAM Streaming (D-13):**
     - Downscale every sampled frame immediately to `target_w = 360` (preserving aspect ratio `h = int(round(orig_h * target_w / orig_w))`), keeping only current + previous grayscale frame + single running background model (`cv2.createBackgroundSubtractorMOG2(history=45, varThreshold=28, detectShadows=False)` or exponential moving average background `cv2.accumulateWeighted` — `accumulateWeighted` uses < 1 MB RAM and is deterministic!).
     - Sample at `~4–5 Hz` (`sample_stride = max(1, int(round(fps / 4.5)))`), capping total decoded frames at `_MAX_FRAMES_TO_SCAN = 1800` (~60 s @ 30 fps) and extracted shots at `12–15` (`_MAX_SHOTS = 14`, min inter-shot spacing `0.35 s`).
   - **Aspect-Aware Default Low-Angle Trapezoid + Center-Court ROI Mask (D-10, D-11):**
     - For behind-baseline footage (~1.7–2.2 m head/fence height), perspective foreshortening strongly compresses the far half-court into a narrow upper band and widens the near baseline across the bottom of the frame:
       - **Landscape (16:9, `aspect >= 1.1`):**
         - `court_level` (head-height ~1.7–2.2 m): Far-Left `(0.36w, 0.34h)`, Far-Right `(0.64w, 0.34h)`, Near-Right `(0.86w, 0.94h)`, Near-Left `(0.14w, 0.94h)`.
         - `high_angle` (elevated/balcony): Far-Left `(0.30w, 0.22h)`, Far-Right `(0.70w, 0.22h)`, Near-Right `(0.88w, 0.92h)`, Near-Left `(0.12w, 0.92h)`.
       - **Portrait (9:16, `aspect < 1.1`):**
         - `court_level`: Far-Left `(0.26w, 0.38h)`, Far-Right `(0.74w, 0.38h)`, Near-Right `(0.95w, 0.92h)`, Near-Left `(0.05w, 0.92h)`.
         - `high_angle`: Far-Left `(0.22w, 0.26h)`, Far-Right `(0.78w, 0.26h)`, Near-Right `(0.94w, 0.90h)`, Near-Left `(0.06w, 0.90h)`.
     - **Center-court ROI polygon mask:** Expand the trapezoid laterally by a small margin (e.g. `±0.08w` on near half, `±0.05w` on far half) and rasterize via `cv2.fillPoly` into a binary uint8 mask, suppressing adjacent courts and spectators outside the target court.
   - **4-Point DLT Homography (`cv2.getPerspectiveTransform`):**
     - Destination corners in `VideoTimelineEvent` top-down court space `[0, 5.18] × [0, 13.40]`:
       `[(0.0, 0.0), (5.18, 0.0), (5.18, 13.40), (0.0, 13.40)]` (Far-Left, Far-Right, Near-Right, Near-Left).
     - If user passed valid 4-point `calibration_points`: scale them from original frame space to downscaled space (if they are in original pixel coords) and compute `H = cv2.getPerspectiveTransform(src_pts, dst_pts)` with determinant/singularity guard.
     - Otherwise, compute `H` from the aspect-aware camera-angle preset trapezoid.
   - **Foot / Ground-Contact Localization (D-08):**
     - Apply foreground mask (frame-diff + running background absdiff, thresholded + morphological close/open to connect torso & legs while removing speckle), masked by the center-court ROI polygon.
     - Find connected contours (`cv2.findContours`), filter out tiny noise (`area < 0.0008 * w * h`).
     - Split candidates into **near-half** and **far-half** using the projected net image-line `v_net` (obtained by projecting court `(2.59, 6.70)` via `H^{-1}` into pixel Y!).
     - For each half-court, select the dominant player blob (largest area weighted by proximity to court center X, avoiding sidelines).
     - **CRITICAL:** Extract the **ground-contact foot point** `(u_foot, v_foot)` where `u_foot = x + w_box / 2` and `v_foot = y + h_box` (the **bottom edge** of the contour, NOT the bounding-box center `y + h_box / 2`!).
     - Project `(u_foot, v_foot)` through `H` into court meters `(x_m, y_m)`.
   - **Observed Per-Half-Court Foot-Depth Calibration (D-10):**
     - When no explicit 4-point calibration was provided, even a good preset trapezoid may slightly under- or over-estimate the camera tilt on a specific gym fence.
     - Collect all observed projected `y_m` values across the clip for the near player (`near_ys`) and far opponent (`far_ys`).
     - If a half-court has observed depth variance (`p90 - p10 >= 0.35 m`), apply a bounded affine depth calibration that maps `[p10, p90]` smoothly onto a realistic singles movement span (e.g. `[7.6, 12.2]` for near player, `[1.2, 5.8]` for far opponent) — preserving exact relative front/mid/back court movement while preventing camera-tilt compression near the net!
     - If one player is temporarily occluded on a shot frame, hold/interpolate their last valid court position with gentle recovery toward T-point (`y ≈ 9.6 m` near / `y ≈ 3.8 m` far) rather than collapsing to `y ≈ 6.7 m`.
   - **Derived Shuttle Landing & Incoming Stroke Inference (D-12):**
     - Anchor incoming shuttle landing `(lx, ly)` near the near player's projected contact point (`px, py`), slightly offset toward the rally trajectory vector and clamped inside `[0.25, 4.93] × [6.85, 13.15]`, then compute `incoming_landing_zone = _zone_from_landing(lx, ly)` (`1..9`).
     - Infer `incoming_core_type_code` using canonical `policy_config.json` codes:
       - Shot 0 (`ball_round == 1`): `10` (`serve start`)
       - `ly >= 11.2` (deep rearcourt) + high opponent rear position or moderate energy → `2` (`clear`) or `5` (`lob`)
       - `ly <= 8.2` (tight front court) + low/moderate motion energy → `4` (`net shot`) if opponent also near front (`oy >= 4.5`), else `1` (`drop`)
       - Mid-to-deep (`8.5 <= ly <= 11.8`) + high motion energy peak → `0` (`smash`) if opponent was deep/mid (`oy <= 4.5`), else `3` (`drive`)
       - Fallback midcourt tactical shot → `6` (`push/rush`) or `7` (`defensive shot`)
   - **Fix `_RALLY_TEMPLATES` stroke codes in `_streaming_python_fallback`:**
     - Ensure fallback templates use canonical `policy_config.json` codes (`0=smash`, `1=drop`, `2=clear`, `3=drive`, `4=net shot`, `5=lob`, `10=serve start`) and span front (`7.8 m`), mid (`9.8 m`), and back (`12.1 m`) court.

---

### 2.4 `QA-19-01`: Phase 18 Review Fixes

1. **`WR-01` (`frontend/scripts/check-bundle-budget.mjs`):**
   - After collecting `entryAssets` (lines 46–62), add:
     ```js
     if (entryAssets.length === 0) {
       console.error(
         '[bundle-budget] ERROR: No local Entry JS or Entry CSS assets found in dist/index.html.'
       );
       process.exit(1);
     }
     ```
   - In the `lazyChecks` loop (line 115), check full HTML including `<link rel="modulepreload">`:
     ```js
     const referencedInHtml =
       entryAssets.some((asset) => asset.href.includes(file)) ||
       html.includes(file);
     ```
   - Also check `html` in the secondary check (lines 132–142) for `PersistentMediaDockHost` or `vision_bundle`.

2. **`WR-02` (`CourtCalibrationModal.tsx:211` & `DrillPlanModal.tsx:48`):**
   - Replace `max-h-[92dvh]` with `max-h-full` on both inner scrollable cards so modal frames never overflow their outer safe-area padding boxes on `390×844` / `428×926` notched iOS viewports.

3. **`IN-01` (`frontend/e2e/helpers/safeArea.ts:96-105` — optional polish):**
   - Emit `[class*="safe-area-inset-top"]` only when `insets.top > 0` and `[class*="safe-area-inset-bottom"]` only when `insets.bottom > 0`.

---

## 3. Pitfalls & Mitigations

| Pitfall | Why It Happens | Mitigation |
|---|---|---|
| **Playwright 256-state `[clip-right]` failure on Row 4** | `geometry.ts` only exempts `overflowY` scroll containers, not `overflowX` | Teach `geometry.ts` to recognize `overflowX === 'auto' \| 'scroll'` containers, validating container bounds, child vertical/safe-area bounds, `>= 44px` height, and zero sibling overlap |
| **Playwright `shot-selector` surface fails to open `RadialStrokeWheel`** | `navigation.ts:71` clicks `[data-testid="court-action-strip"] button:first` | Add `data-testid="open-shot-sheet-btn"` to the `"All"` button and update `navigation.ts:71` |
| **Video timeline events still collapse to net on the Tactical Court** | `PersistentMediaDockHost.tsx` passes top-down `VideoTimelineEvent` Y (`[6.7..13.4]` player, `[0..6.7]` opp) directly to bottom-up `clampToHalfCourt` | Flip `toBoardY = 13.4 - yM` in `PersistentMediaDockHost.tsx` and update `PersistentMediaDockHost.test.tsx` |
| **Existing `tier2Client.test.ts` breaks when `canAttemptNetwork` allows same-origin** | `tier2Client.test.ts` explicitly passes `''` as `baseUrl` expecting zero network calls | Treat `baseUrl === undefined` as same-origin `/api` fallback, while explicit `baseUrl === ''` still returns `false` in `canAttemptNetwork` |
| **Service Worker intercepts `/api/v1/video/*` in `vite preview` / PWA** | Workbox `navigateFallback` or default caching catches `/api/*` | Add `navigateFallbackDenylist: [/^\/api\//]` and `NetworkOnly` runtimeCaching rule for `/^\/api\/.*$/i` in `vite.config.ts` |
| **OpenCV missing in `uv` venv** | `pyproject.toml` didn't list `opencv-python-headless` | Run `uv add opencv-python-headless` and verify `uv run python -c "import cv2"` |
| **Jargon guardrail failure on new copy** | Accidental use of `FastAPI`, `HTTP`, `Tier-2`, `homography`, `DLT` in error messages or angle toggle | Use plain grassroots coaching language in `translations.ts` and verify via `jargon-guardrail.spec.ts` |
| **jsdom `scrollIntoView` TypeError** | jsdom doesn't implement `Element.prototype.scrollIntoView` | Guard with `if (typeof el?.scrollIntoView === 'function')` in `InlineQuickShotStrip` |

---

## 4. Validation Architecture

### Test Frameworks & Commands
| Suite | Framework | Command | Scope |
|---|---|---|---|
| **Frontend Unit Tests** | Vitest 3.2.4 + Testing Library (`jsdom`) | `cd frontend && npm test` | Components, hooks, `tier2Client`, `translations`, `PersistentMediaDockHost`, `App` |
| **Frontend Typecheck** | TypeScript 5.7 | `cd frontend && npm run typecheck` | Strict TS compilation |
| **Production Build + Bundle Budget** | Vite 6 + `check-bundle-budget.mjs` | `cd frontend && npm run build && node scripts/check-bundle-budget.mjs --strict` | `<= 200 KB` gz main shell + lazy chunk isolation + `WR-01` guards |
| **Playwright Multi-Viewport E2E** | Playwright 1.65.2 (Chromium, `vite preview`) | `cd frontend && npm run test:e2e` | 256 Full Cartesian layout states, dock persistence, zero-jargon guardrail |
| **Backend API & CV Tests** | pytest 8.2+ + FastAPI `TestClient` + OpenCV | `uv run pytest -v` | FastAPI video routes, schema validation, OpenCV synthetic low-angle video CV projection |

### Per-Requirement Verification Map
| Req ID | Verification Method | Target Tests / Assertions |
|---|---|---|
| **UX-19-01** | Vitest + Playwright (`layout-matrix.spec.ts`, `jargon-guardrail.spec.ts`) + Bundle Budget | 1. `InlineQuickShotStrip` renders all 11 strokes in frequency order with `>= 44px` chips.<br>2. One-tap chip updates `incoming-shot-label` directly without opening `RadialStrokeWheel`.<br>3. `"All"` button (`open-shot-sheet-btn`) opens `RadialStrokeWheel`.<br>4. All 256 Playwright layout states pass with zero overflow, zero clipping, zero overlap.<br>5. Main shell stays `<= 200 KB` gz. |
| **CV-19-01** | Vitest (`tier2Client.test.ts`, `useVideoAnalysis.test.ts`, `VideoAnalysisDock.test.tsx`) + `vite.config.ts` check | 1. `canAttemptNetwork()` returns `true` when online even when `VITE_API_BASE_URL` is unset, calling relative `/api/v1/...`.<br>2. `canAttemptNetwork()` returns `false` when `navigator.onLine === false` (or explicit `''` override).<br>3. Unreachable backend reports plain-language `server_unreachable` error (never false offline/Wi-Fi error) and keeps Analyze button enabled online.<br>4. `vite.config.ts` proxies `/api` in both `server` and `preview` and Workbox excludes `/api/*`. |
| **CV-19-02** | pytest (`tests/test_api.py` + `tests/test_cv_worker.py`) + Vitest (`PersistentMediaDockHost.test.tsx`, `VideoAnalysisDock.test.tsx`) + Playwright (`dock-persistence.spec.ts`) | 1. Synthetic behind-baseline low-angle 16:9 AND 9:16 MP4 videos (generated via `cv2.VideoWriter` in pytest with moving player rectangles at front, mid, and back court + distractor sideline motion) project near-player across `[7.5..12.8]` and far-opponent across `[0.8..5.8]` with full depth spread (NOT collapsed near `y ≈ 6.7 m`).<br>2. `camera_angle` (`"court_level"` / `"high_angle"`) and 4-point `court_calibration_points` accepted and applied.<br>3. `PersistentMediaDockHost` flips top-down `VideoTimelineEvent` Y to bottom-up Tactical Board Y so pucks render at front/mid/back court instead of clamping at `6.60 / 6.80`.<br>4. Up to 12–15 shots extracted with derived landing zones and canonical `policy_config.json` stroke codes. |
| **QA-19-01** | `check-bundle-budget.mjs --strict` + Vitest + Playwright | 1. `check-bundle-budget.mjs` fails non-zero on empty `entryAssets` and catches `<link rel="modulepreload">` leaks.<br>2. `CourtCalibrationModal` and `DrillPlanModal` use `max-h-full` inside safe-area backdrops.<br>3. Full Vitest, Playwright (256 states + dock + jargon), and pytest suites pass 100%. |

### Wave-0 Test Gaps to Create During Implementation
1. **`tests/test_cv_worker.py` (new):** Unit & synthetic-video OpenCV tests covering 16:9 and 9:16 behind-baseline low-angle videos, sideline spectator suppression, foot-contact vs. bbox-center depth spread, explicit 4-point calibration, `camera_angle` toggle (`court_level` vs. `high_angle`), 12–15 shot cap, and graceful fallback on unreadable clips.
2. **`frontend/src/components/InlineQuickShotStrip.test.tsx` (new):** Unit tests for frequency ordering, 1-tap selection, `aria-pressed` state, 4-language localization, `"All"` button trigger, and `scrollIntoView` auto-scroll on external stroke change.
3. **Extended assertions in existing suites:**
   - `frontend/src/api/tier2Client.test.ts`: same-origin relative `/api/v1/...` calls when `baseUrl` is `undefined`, plus `getLastVideoFailureReason()` taxonomy.
   - `frontend/src/hooks/useVideoAnalysis.test.ts` & `VideoAnalysisDock.test.tsx`: `server_unreachable` vs `offline` error differentiation, `camera_angle` toggle state + `court_calibration_points` forwarding.
   - `frontend/src/components/PersistentMediaDockHost.test.tsx`: Y-axis conversion verifying near-player and far-opponent span full court depth without net clamping.
   - `frontend/e2e/layout-matrix.spec.ts` / `dock-persistence.spec.ts`: verify inline quick shot selection and full-depth puck movement on video stepper.
