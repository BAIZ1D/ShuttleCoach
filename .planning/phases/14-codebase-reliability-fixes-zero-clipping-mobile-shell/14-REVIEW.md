---
phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
reviewed: 2026-11-20T02:28:00Z
status: issues_found
severity_summary:
  critical: 0
  high: 0
  medium: 0
  low: 2
  info: 1
commits_reviewed:
  - 0e8e4d8
  - a20331c
  - 3262864
  - 7bfe8b5
  - c6c7834
  - 68f12a4
  - 52b3b99
  - 08a9ec7
  - 87e1933
---

# Phase 14 Advisory Code Review

**Scope:** All 9 Phase 14 implementation commits (`0e8e4d8`..`87e1933`) across `frontend/index.html`, `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/drills/`, `frontend/src/hooks/`, and `frontend/src/components/`.
**Result:** No critical, high, or medium issues found. Two low-severity accessibility/touch-ergonomics items and one info-level test note are recorded below for future polish.

---

## Findings

### [LOW-01] Focusable `<button>` inside `aria-hidden="true"` collapsed `CoachingPeekBar` while expanded
- **File:** `frontend/src/components/CoachingPeekBar.tsx` (lines 127–154)
- **Details:** To keep Row 3 `court-stage` height stable when `isExpanded` is `true`, the collapsed Row 4 `<section data-testid="coaching-peek-bar">` remains mounted with `aria-hidden={isExpanded || undefined}`. However, it still renders `renderPeekHeaderButton(false)`, which is a natively focusable `<button>` without `tabIndex={-1}` or `disabled`/`inert`. Keyboard and switch-access users can tab into an obscured, `aria-hidden` button behind the `z-30` scrim.
- **Suggested Fix:** Pass `tabIndex={isExpanded ? -1 : undefined}` (and `disabled={isExpanded}`) to the obscured collapsed header button when `isExpanded` is `true` (or apply the `inert` attribute to the hidden `<section>`), and optionally add an `Escape` key listener to collapse the expanded sheet for parity with `RadialStrokeWheel`.

### [LOW-02] Off-handle pointer release may skip `onPointerUp` on `coaching-drag-handle`
- **File:** `frontend/src/components/CoachingPeekBar.tsx` (lines 40–53, 134–144, 170–180)
- **Details:** `handleDragPointerDown` and `handleDragPointerUp` are attached to `data-testid="coaching-drag-handle"`, which is `~16px` tall (`pt-2 pb-1` around a `4px` pill). On real touchscreens, when a user swipes >28px up or down, their finger leaves the handle's bounding box before `pointerup` fires. Without `e.currentTarget.setPointerCapture?.(e.pointerId)` in `handleDragPointerDown` (and resetting `dragStartY.current = null` in `onPointerCancel`), the `pointerup` event can fire on the parent/scrim instead of the handle, silently dropping the swipe gesture (though tap-to-toggle on the header button and scrim tap still work reliably).
- **Suggested Fix:** Call `e.currentTarget.setPointerCapture?.(e.pointerId)` inside `handleDragPointerDown` and attach `onPointerCancel={() => { dragStartY.current = null; }}`.

### [INFO-01] Unwrapped async mount updates emit React `act(...)` stderr warnings in `App.test.tsx`
- **File:** `frontend/src/App.test.tsx` (lines 6–83)
- **Details:** `useTacticalBoard` triggers async `checkLatestModel()` and `predictor.predict(query)` promises on initial mount, causing React Testing Library to print `An update to App inside a test was not wrapped in act(...)` to `stderr` during `npm test`. All assertions pass and there is no production impact.
- **Suggested Fix:** Mock `checkLatestModel` or await an initial settled element (`await screen.findByTestId('coaching-peek-bar')` / `waitFor`) in `App.test.tsx` when next touching the test suite.

---

## Verified Clean Areas

- **State & Race-Condition Safety:** `useTacticalBoard.ts` cancels pending weakness debounce timers on effect cleanup, strong-zone resolution, `resetProfile()`, and unmount; `applyRadarUpdate` performs a single functional `setQuery` update with finite-number and court-envelope clamping. `useLivePerception.ts` guards async `classifyKinematic`, `getUserMedia`, and `PoseTracker.init` calls with `sessionTokenRef` and resets drill-throttle refs in `cleanupResources` and `setMode`.
- **Security & Input Validation:** All stroke codes are clamped to closed-set `0..10` and mapped against static dictionaries aligned with `models/onnx/policy_config.json`; `AudioCueBanner` uses `pointer-events-none` at `z-[70]` and JSX auto-escaping; developer-only `Test v2 Staging Handshake` UI has been removed from end-user chrome.
- **Responsive Layout & Mobile Browser Traps:** `index.html` restores pinch-zoom accessibility (`viewport-fit=cover` without `user-scalable=no`); both mobile `<select>` elements use `text-base` (16px); CSS `calc()` operators in `index.css` have valid surrounding whitespace; z-index layers (`z-10` -> `z-20` -> `z-30` -> `z-50` -> `z-[70]`) are clean and non-colliding.
