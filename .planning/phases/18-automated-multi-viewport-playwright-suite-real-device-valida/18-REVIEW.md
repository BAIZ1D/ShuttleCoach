---
phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
reviewed: 2026-12-08T03:08:30Z
depth: standard
files_reviewed: 15
files_reviewed_list:
  - frontend/e2e/dock-persistence.spec.ts
  - frontend/e2e/helpers/geometry.ts
  - frontend/e2e/helpers/navigation.ts
  - frontend/e2e/helpers/safeArea.ts
  - frontend/e2e/jargon-guardrail.spec.ts
  - frontend/e2e/layout-matrix.spec.ts
  - frontend/package.json
  - frontend/playwright.config.ts
  - frontend/scripts/check-bundle-budget.mjs
  - frontend/src/components/CourtCalibrationModal.tsx
  - frontend/src/components/DrillPlanModal.tsx
  - frontend/src/components/LiveCameraDock.tsx
  - frontend/src/components/SettingsDrawer.tsx
  - frontend/src/components/VideoAnalysisDock.tsx
  - frontend/vite.config.ts
findings:
  critical: 0
  warning: 2
  info: 1
  total: 3
status: issues_found
---

# Phase 18: Code Review Report

**Reviewed:** 2026-12-08T03:08:30Z
**Depth:** standard
**Files Reviewed:** 15
**Status:** issues_found

## Summary

Reviewed all 15 source, configuration, build-script, and Playwright E2E files created or modified in Phase 18 (`18-01` and `18-02`). Overall implementation quality is strong: Playwright is cleanly isolated from Vitest, bound to loopback `127.0.0.1`, and uses deterministic language-invariant `data-testid` selectors; `check-bundle-budget.mjs` enforces strict `frontend/dist/` path containment; and the Full Cartesian layout, dock-persistence, and zero-jargon specs have clear, non-flaky assertions.

No Critical/Blocker issues were found. Two Warnings and one Info item were identified around bundle-budget `modulepreload`/empty-parse edge cases and modal card `max-h-[92dvh]` sizing inside safe-area-padded backdrops on notched iOS viewports.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: `check-bundle-budget.mjs` misses `<link rel="modulepreload">` leaks and silently passes when zero entry assets are parsed

**File:** `frontend/scripts/check-bundle-budget.mjs:46-62, 115-142`
**Classification:** WARNING
**Issue:**
1. Lazy-chunk isolation (`referencedInHtml` at line 115 and the secondary check at lines 132-142) only inspects `entryAssets`, which collects `<script src="...">` and `<link rel="stylesheet" href="...">` tags. If a future change accidentally turns a lazy `import()` of `PersistentMediaDockHost` or `vision_bundle` into a static import of a split chunk, Vite emits `<link rel="modulepreload" crossorigin href="/assets/...">` in `dist/index.html`, which would not be in `entryAssets` and would bypass the isolation check.
2. If `entryAssets.length === 0` (for example, if HTML formatting changes or a build emits an unexpected `index.html`), `totalGzBytes` stays `0`, `overBudget` is `false`, and the script reports `0.00 KB gz` and exits `0` (`OK`) even with `--strict`.

**Fix:**
```js
if (entryAssets.length === 0) {
  console.error(
    '[bundle-budget] ERROR: No local Entry JS or Entry CSS assets found in dist/index.html.'
  );
  process.exit(1);
}

// In the lazyChecks loop, check the full HTML (including modulepreload links):
const referencedInHtml =
  entryAssets.some((asset) => asset.href.includes(file)) || html.includes(file);
```

### WR-02: Modal scroll card `max-h-[92dvh]` can overflow safe-area padding box on notched iOS viewports

**File:** `frontend/src/components/CourtCalibrationModal.tsx:207-211` (and `frontend/src/components/DrillPlanModal.tsx:44-48`)
**Classification:** WARNING
**Issue:** Both modals apply safe-area insets on the outer fixed backdrop (`pt-[max(...,env(safe-area-inset-top))] pb-[max(...,env(safe-area-inset-bottom))]`), while the inner scrollable card sets `max-h-[92dvh]`. On a `390×844` notched iOS viewport (`safeTop = 47px`, `safeBottom = 34px`), the available height inside the safe-area padding box is `763px` (`90.4dvh`), whereas `92dvh` is `776.5px`. When modal content exceeds `763px` (such as `DrillPlanModal` with 3–4 weekly cards), the modal card frame overflows the outer container's safe-area padding by ~13.5px (~6.7px top and bottom). Interactive controls still clear the notch due to the inner card's `p-5`/`p-3` padding, so usability is not broken, but the modal frame itself encroaches on the safe-area margin.

**Fix:**
```tsx
// CourtCalibrationModal.tsx:211
className="w-full max-w-2xl overflow-y-auto max-h-full rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-5 text-slate-100 shadow-2xl space-y-4"

// DrillPlanModal.tsx:48
className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4 max-h-full overflow-y-auto"
```

## Info

### IN-01: Safe-area CSS fallback injects both top and bottom `!important` rules unconditionally

**File:** `frontend/e2e/helpers/safeArea.ts:96-105`
**Classification:** INFO
**Issue:** When Chromium CDP safe-area emulation does not take effect and `verifyOrFallbackSafeArea` injects its fallback stylesheet, both `[class*="safe-area-inset-top"]` and `[class*="safe-area-inset-bottom"]` use `max(0.75rem, ${insets.top|bottom}px) !important`. If a profile with an asymmetric inset (e.g., `top: 0, bottom: 34`) were added in the future, `max(0.75rem, 0px) !important` would shrink `SettingsDrawer`'s `1.25rem` top padding to `0.75rem`. Current notched profiles use `47px` / `34px`, both larger than `1.25rem`, so behavior is unaffected today.
**Fix:** Emit the `safe-area-inset-top` rule only when `insets.top > 0` and the `safe-area-inset-bottom` rule only when `insets.bottom > 0`.

---

_Reviewed: 2026-12-08T03:08:30Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
