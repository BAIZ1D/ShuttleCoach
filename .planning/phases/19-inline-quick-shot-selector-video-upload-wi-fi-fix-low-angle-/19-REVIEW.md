---
phase: 19
status: issues_found
depth: standard
findings_count: 4
critical: 0
warning: 2
info: 2
---

# Phase 19 Code Review

**Scope:** Phase 19 (`e7535fb~1..HEAD`) — Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Camera Angle Toggle, OpenCV Low-Angle Foot-Contact Homography, and Phase 18 Review Hardening.
**Depth:** `standard`
**Files Reviewed:** 16 source files across `frontend/src/`, `frontend/scripts/`, `frontend/vite.config.ts`, and `src/api/`.

## Summary

Phase 19 delivers a clean, well-tested implementation across the React PWA and FastAPI/OpenCV backend:
- Row 4 `InlineQuickShotStrip` and pinned `All` / `Reset Rally` controls maintain 44px+ touch targets, proper `aria-pressed` semantics, and 4-language (`en`, `id`, `ms`, `th`) i18n parity.
- Phase 18 advisory items (`resolveDistAsset` path-traversal guard in `check-bundle-budget.mjs` and `max-h-full` modal bounds) are properly resolved.
- Top-down video Y to bottom-up tactical board Y conversion in `PersistentMediaDockHost.tsx` (`COURT.lengthM - yM`) is mathematically consistent with `VideoTimelineEvent` bounds and `courtGeometry.ts`.
- FastAPI `camera_angle` validation, loopback CORS allowlist, and OpenCV bounded-memory streaming with `finally` temp-file cleanup are solid.

Two **Warning** findings and two **Info** findings were identified. No **Critical** security or data-loss issues were found.

---

## Findings

### Warnings

#### `WR-01` — Calibration pixel coordinate-space mismatch shrinks explicit 4-point homography on HD/4K videos
- **Locations:**
  - `frontend/src/hooks/useVideoAnalysis.ts:264-281`
  - `src/api/cv_worker.py:150-167`
- **Issue:** `CourtCalibrationModal` stores `storedHomography.corners` in a fixed `640×360` logical pixel space (`FRAME_WIDTH = 640`, `FRAME_HEIGHT = 360`), and `useVideoAnalysis.ts` forwards those raw coordinates as `court_calibration_points` without normalizing them to `[0, 1]` or including the calibration frame dimensions. On the backend, `_compute_homography` scales `candidate` by `w / orig_w` and `h / orig_h` whenever `candidate[:, 0].max() > w * 1.05` or `candidate[:, 1].max() > h * 1.05`, assuming the points are in the uploaded video's native `orig_w × orig_h` pixel resolution.
- **Impact:** When a user who has previously saved Court Calibration uploads a 1920×1080 or 1080×1920 smartphone video, the `640×360` corners trigger the scaling branch and are shrunk by `640 / orig_w` (e.g. `~0.33×` into the top-left corner of the 360px working frame). Because the shrunk quad still exceeds `0.01 * w * h` (~4–5% of frame area on 1080p), it passes validation, sets `used_explicit = True`, masks out the real court via `_build_center_court_roi_mask`, and bypasses `_calibrate_half_court_depths`, breaking player projection on HD/4K clips.
- **Recommendation:** Normalize `court_calibration_points` to `[0, 1]` relative to `(640, 360)` (or send explicit calibration frame dimensions) and project normalized `[0, 1]` points against `(w, h)` in `_compute_homography`. Alternatively, only forward stored calibration when it matches the uploaded clip's aspect ratio and uses normalized coordinates.

#### `WR-02` — Workbox `runtimeCaching` regex `/^\/api\/.*$/i` never matches `url.href`
- **Location:** `frontend/vite.config.ts:52-57`
- **Issue:** In `workbox-routing/RegExpRoute.js`, `RegExp` patterns are executed against `url.href` (e.g., `http://localhost:4173/api/v1/video/sessions/...`), not `url.pathname`. Anchoring the regex with `^\/api\/` means `regExp.exec(url.href)` always returns `null`, leaving the `NetworkOnly` runtime caching route in the generated `dist/sw.js` unreachable. (Note: `navigateFallbackDenylist: [/^\/api\//]` is unaffected because `NavigationRoute` tests `url.pathname`.)
- **Impact:** While `GET /api/*` requests currently fall through to the network because no precache entry matches them, the explicit `NetworkOnly` guard intended to guarantee API bypass is dead code and will not protect `/api/*` if broader runtime caching rules are added later.
- **Recommendation:** Use a function matcher `urlPattern: ({ url }) => url.pathname.startsWith('/api/')` (or unanchored `/\/api\//i`) so Workbox's `NetworkOnly` handler actually matches same-origin `/api/*` requests.

---

### Info

#### `IN-01` — Boolean `cancelledRef` in `useVideoAnalysis` could allow stale run interleaving if restarted before a fetch settles
- **Location:** `frontend/src/hooks/useVideoAnalysis.ts:156, 255, 283, 431-438`
- **Issue:** `cancelAndReset` sets `cancelledRef.current = true`, and a subsequent `uploadAndAnalyze` resets it to `false`. If a caller cancels and immediately starts a new upload before a previous `fetch` resolves, the earlier invocation can observe `cancelledRef.current === false` and overwrite progress/timeline state. Currently mitigated in `VideoAnalysisDock` because `cancelAndReset` is only called on close/unmount.
- **Recommendation:** Replace the boolean flag with a monotonic `runIdRef` (`const runId = ++runIdRef.current;` and check `runIdRef.current !== runId` after each `await`).

#### `IN-02` — `InlineQuickShotStrip` smooth-scrolling ignores `prefers-reduced-motion`
- **Location:** `frontend/src/components/InlineQuickShotStrip.tsx:33-42`
- **Issue:** `activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })` always uses smooth scrolling even when `prefers-reduced-motion: reduce` is enabled (unlike `.animate-reticle-pulse` in `frontend/src/index.css`).
- **Recommendation:** Check `window.matchMedia?.('(prefers-reduced-motion: reduce)').matches` and use `behavior: 'auto'` when reduced motion is preferred.
