# Stack Research: v2.1 Mobile UX Overhaul, Visual Redesign & Reliability

**Domain:** Offline-first Mobile Tactical Coaching PWA (BWF Badminton Court UI, Persistent Media Dock, Automated Mobile Viewport & E2E Validation)
**Researched:** 2026-11-20
**Confidence:** HIGH

> **Scope Note:** Existing v1.0/v2.0 validated stack (`Vite 6.4.1`, `React 19.1.0`, `TypeScript 5.7.3`, `Tailwind CSS 3.4.17`, `vite-plugin-pwa 2.0.0`, `onnxruntime-web 1.31.1`, `@mediapipe/tasks-vision 1.2.3`, `lucide-react 0.511.0`, `Vitest 3.2.4`, `FastAPI`) is already proven and ships a `99.2 KB` gzipped main shell (`313 KB` uncompressed `index-*.js`). This document specifies **only** the stack additions, native platform primitives, and dev tooling required for **v2.1** while strictly preserving the `<= 200 KB` gzipped shell budget and 100% offline operation.

---

## Executive Recommendation

**Add zero (`0`) new production `dependencies`.** Add **one (`1`) new `devDependency`**: `@playwright/test` (`1.65.1`).

Every v2.1 runtime capability — zero-clipping mobile layout (`360px–428px+`), safe-area insets, authentic BWF tournament court & numbered arrow SVG rendering, and the persistent collapsible Live Camera / Video Analysis dock — is best implemented with **native CSS, Tailwind 3.4 tokens, native SVG `<defs>`/`<marker>` primitives, and React 19 state lifting**. Adding animation, canvas, or component-kit libraries would erode the `99 KB` bundle budget without solving the actual codebase root causes (fixed-position collisions in `App.tsx`, missing `env(safe-area-inset-*)` padding, and conditional unmounting of `LiveCameraModal`/`VideoAnalysisModal`).

---

## Recommended Stack (v2.1 Additions & Primitives)

### Core Additions (Dev / Validation Only)

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **`@playwright/test`** | `^1.65.1` (verified via npm registry) | Automated multi-viewport mobile clipping/overflow checks & dock-to-court E2E validation | Existing `Vitest + jsdom` (`frontend/vite.config.ts:53`) has **no CSS layout engine** (`getBoundingClientRect()`, `scrollWidth`, `100dvh`, and flex wrapping all return `0` in jsdom). Playwright runs real Chromium (and optional WebKit) against the production `vite preview` build across exact mobile viewports (`360x800`, `375x667`, `390x844`, `428x926`) to mathematically assert zero horizontal/vertical overflow, zero overlapping controls, and live dock-to-court state sync. |

### Native Platform & Existing Stack Primitives (0 KB Bundle Overhead)

| Capability | Primitive / Existing Tech | Codebase Integration Point | Why Recommended |
|------------|---------------------------|----------------------------|-----------------|
| **Zero-Clipping Mobile Shell** | CSS `100dvh` (`h-[100dvh]`) + Flex-Column Layout (`flex flex-col`, `flex-1 min-h-0`, `shrink-0`) + `overscroll-behavior: none` | `frontend/src/App.tsx:71-126`, `frontend/src/index.css:6-17` | Replaces fragile `fixed top-3` (`TopCornerControls.tsx:26`), `fixed bottom-20 right-3` (`App.tsx:107`), and `fixed bottom-0` (`CoachingPeekBar.tsx:85`) overlays that currently overlap the court pucks and clip on `360px` phones. Putting Header, Collapsible Dock, Court (`flex-1 min-h-0`), and Bottom Sheet in explicit flex tracks makes overlap geometrically impossible. |
| **Notch & Home-Indicator Safe Areas** | CSS `env(safe-area-inset-top/bottom/left/right)` + Tailwind `tailwind.config.js` custom spacing utilities | `frontend/index.html:7` (already has `viewport-fit=cover`), `frontend/tailwind.config.js`, `frontend/src/index.css` | `index.html` already activates `viewport-fit=cover`, but **zero** components currently apply `env(safe-area-inset-*)`. Adding `--sat`/`--sab` CSS vars and Tailwind utilities (`pt-safe`, `pb-safe`) prevents iOS Dynamic Island and gesture-bar clipping at `0 KB` JS cost. |
| **Authentic BWF Tournament Court & Shot Arrows** | Native SVG 2 (`<defs>`, `<linearGradient>`, `<marker>`, `vectorEffect="non-scaling-stroke"`, `paintOrder="stroke"`) + existing `courtGeometry.ts` & `bezierPath.ts` | `frontend/src/components/CourtCanvas.tsx`, `frontend/src/components/CourtOverlay.tsx` | Renders rich BWF emerald/teal tournament mat gradients, crisp 40mm regulation court lines, labeled 3×3 tactical zones, a distinct **incoming shot arrow**, and **numbered (`#1`, `#2`, `#3`) return arrows** with win-percentage badges (`78%`) that scale cleanly to any DPI without canvas blur or library bloat. |
| **Collapsible Split / Mini-Player Dock** | React 19 persistent mount state + CSS Grid/Flex height transitions (`transition-[max-height]`, `aspect-video`) + native `<video playsInline muted>` | `frontend/src/App.tsx:210-250`, `LiveCameraModal.tsx`, `VideoAnalysisModal.tsx` | Currently `App.tsx` conditionally unmounts `{isLiveCameraOpen && <LiveCameraModal />}` and `{isVideoAnalysisOpen && <VideoAnalysisModal />}`, tearing down `MediaStream`, `PoseLandmarker`, and video timeline state on close. Keeping the lazy-loaded dock mounted in `'expanded' | 'mini'` CSS states preserves live perception & timeline sync while keeping the court visible and interactive. |
| **Bundle Size Guardrail** | Node built-in `zlib.gzipSync` check (or existing build verification script) | `frontend/package.json` / CI check | Enforces the `<= 200 KB` gzipped main shell invariant after every v2.1 UI/SVG refactor without adding Webpack/Rollup analyzer bloat to runtime. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| **Playwright Chromium** (`npx playwright install chromium`) | Headless mobile viewport emulation (`isMobile: true`, `hasTouch: true`, `deviceScaleFactor: 2/3`) | Install **Chromium only** by default to stay lean on Apple Silicon M1 8GB RAM (~150 MB disk, fast execution). Add `--with-deps` only in Linux CI. Optionally install WebKit (`npx playwright install webkit`) for local iOS Safari `100dvh` spot checks. |
| **Playwright `webServer` config** (`playwright.config.ts`) | Boots `npm run preview -- --port 4173` automatically before E2E tests | Tests the actual production Vite + Workbox bundle (not just dev mode), catching lazy-chunk loading and Service Worker offline behavior. |
| **Tailwind CSS 3.4.17** (already installed) | Custom design tokens in `frontend/tailwind.config.js` | Extend `theme.extend.colors` with BWF tournament mat palette (`bwf-mat`, `bwf-runoff`, `bwf-line`, `chrome-surface`) and `theme.extend.spacing` with `safe-top`/`safe-bottom` using `env(safe-area-inset-*)`. |

---

## Installation

```bash
cd frontend

# Install Playwright test runner as a devDependency (0 bytes added to production bundle)
npm install -D @playwright/test@^1.65.1

# Install Chromium browser binary for mobile viewport & E2E suites (lean for M1 8GB RAM)
npx playwright install chromium
```

Recommended `frontend/package.json` script additions:
```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| **`@playwright/test` (`1.65.1`)** | **Vitest Browser Mode** (`@vitest/browser` + Playwright provider) | Use if you want component-level real-browser unit tests inside Vitest. For v2.1, full-app multi-viewport layout assertions, PWA offline tests, and dock-to-court E2E flows are cleaner and better supported in native `@playwright/test` with its built-in `devices` presets, trace viewer, and screenshot diffs. |
| **`@playwright/test` (`1.65.1`)** | **Cypress** | Use only if a team already has a Cypress suite. Cypress uses a heavier Electron shell (worse on M1 8GB RAM), lacks native WebKit/iOS emulation, and has weaker multi-viewport mobile touch emulation. |
| **Native React SVG (`CourtCanvas` + `CourtOverlay`)** | **HTML5 Canvas / Konva (`react-konva`)** | Use Konva/Canvas only when rendering 500+ animated particles at 60 FPS. A badminton court with 2 pucks, 9 zones, 1 incoming arrow, and 3 return arrows has <40 primitives — SVG is sharper on Retina mobile screens, natively accessible (`aria-label`, `data-testid`), and `0 KB` extra JS. |
| **CSS Transitions + `prefers-reduced-motion`** | **Framer Motion (`motion`)** | Use `motion` for physics-based gesture springs across complex multi-screen apps. For a single collapsible dock strip and bottom coaching sheet, CSS transitions (`transform`, `opacity`, `grid-template-rows`) deliver 60 FPS GPU-composited motion at `0 KB` JS. |
| **Tailwind CSS `3.4.17` (keep existing)** | **Upgrade to Tailwind CSS v4** | Upgrade in a dedicated maintenance milestone, not during a UX/layout overhaul. Tailwind 3.4 already supports `100dvh`, arbitrary `env(safe-area-inset-*)` values, `tabular-nums`, and container queries without breaking `tailwind.config.js` or PostCSS. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **`framer-motion` / `motion` / `react-spring`** | Adds `35–55 KB` gzipped JS to the main shell, eating ~40% of the remaining bundle budget for animations CSS handles natively. | Native CSS transitions (`transition-transform`, `transition-all`) + `@media (prefers-reduced-motion: reduce)` in `frontend/src/index.css`. |
| **`vaul` / `@radix-ui/react-dialog` / `@headlessui/react` / `mui`** | Adds unnecessary JS runtime, portal focus-trap conflicts with persistent dock + interactive SVG court pointers, and styling overrides. | Lightweight custom Tailwind flex/sheet components with explicit `aria-expanded`, `aria-label`, and `Escape` key handlers. |
| **`d3` / `konva` / `fabric` / `recharts`** | Adds `50–150+ KB` gzipped JS and breaks direct DOM/SVG `data-testid` assertions used by existing Vitest + new Playwright suites. | Native SVG `<defs>`, `<linearGradient>`, `<marker>`, `<path>`, and `<text>` in `CourtCanvas.tsx` and `CourtOverlay.tsx`. |
| **`react-draggable` / `react-rnd` for Mini-Player Dock** | Adds touch-event capture conflicts with `useCourtPointers.ts` (`setPointerCapture`) and causes off-screen clipping on 360px phones. | Deterministic CSS flex-docked strip (top split / compact mini-bar) with clear expand/minimize/close buttons (`min-h-[44px]`). |
| **External Web Fonts (Google Fonts CDN)** | **Violates 100% offline PWA requirement** in rural SEA schools and causes FOUT/CLS layout shifts during mobile clipping tests. | Existing offline system font stack in `frontend/src/index.css:14` (`Inter, system-ui, -apple-system, ...`) + `font-variant-numeric: tabular-nums` (`tabular-nums`). |
| **Testing Layout Clipping in `jsdom` (Vitest)** | `jsdom` does not run CSS layout; `getBoundingClientRect()` always returns `{ width: 0, height: 0 }`, giving false positives on overflow bugs. | `@playwright/test` against real Chromium layout engine (`vite preview`). |
| **`maximum-scale=1.0, user-scalable=no` in `index.html`** | Currently in `frontend/index.html:7`; blocks WCAG pinch-to-zoom accessibility on mobile browsers while `touch-action: none` on `CourtCanvas.tsx:116` already prevents accidental zoom when dragging pucks. | Keep `width=device-width, initial-scale=1.0, viewport-fit=cover` and rely on `touch-action: none` on the interactive court SVG only. |

---

## Stack Patterns by Variant

**For Mobile Viewport Clipping & Overflow Verification (Playwright):**
- Define a deterministic viewport matrix in `frontend/playwright.config.ts`:
  - `android-small` (`360x800`, DPR 2, `isMobile: true`, `hasTouch: true`) — represents budget SEA smartphones (Redmi / Galaxy A-series).
  - `iphone-se` (`375x667`, DPR 2) — shortest modern iOS viewport; catches vertical clipping first.
  - `iphone-14` (`390x844`, DPR 3) — standard modern mobile viewport.
  - `iphone-14-pro-max` (`428x926`, DPR 3) — upper phone bound.
- Simulate iOS safe-area insets in headless Chromium by overriding CSS custom properties (`--sat: 47px; --sab: 34px;`) in a dedicated Playwright test case, since headless Chromium defaults `env(safe-area-inset-*)` to `0px`.
- Assert on every viewport and dock state (`closed`, `expanded`, `mini`):
  1. `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow).
  2. Every visible interactive button/control has `rect.left >= 0 && rect.right <= viewport.width && rect.top >= 0 && rect.bottom <= viewport.height`.
  3. Zero bounding-box intersection between top controls, bottom sheet, and the active court SVG container.

**For Safe-Area CSS Tokens (`frontend/src/index.css` + `frontend/tailwind.config.js`):**
- Define CSS variables with `env()` fallbacks so both real devices and Playwright safe-area tests work identically:
  ```css
  :root {
    --sat: env(safe-area-inset-top, 0px);
    --sab: env(safe-area-inset-bottom, 0px);
    --sal: env(safe-area-inset-left, 0px);
    --sar: env(safe-area-inset-right, 0px);
  }
  ```
- Expose `pt-safe`, `pb-safe`, `pl-safe`, `pr-safe` in `tailwind.config.js` using `max(0.5rem, var(--sat))` / `var(--sab)`.

**For Fake Camera / Video Testing in Playwright:**
- Pass Chromium launch args `--use-fake-ui-for-media-stream` and `--use-fake-device-for-media-stream` in `playwright.config.ts` so Live Camera dock tests run deterministically in headless CI without real webcam hardware.

---

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `@playwright/test@^1.65.1` | Node `v20.20.2` (active workspace runtime) & Vite `6.4.1` | Fully compatible; Playwright requires Node 18+. Keep Playwright tests in `frontend/e2e/` and exclude `e2e/**` in `vite.config.ts` `test.exclude` so Vitest (`vitest run`) does not attempt to execute Playwright specs! |
| `tailwindcss@3.4.17` | `postcss@8.4.53`, `autoprefixer@10.4.21`, `vite@6.4.1` | Already installed and verified. Native `h-[100dvh]`, `min-h-0`, `tabular-nums`, and arbitrary `env(...)` utilities work out of the box. |
| `vite-plugin-pwa@2.0.0` | `vite@6.4.1` | No changes needed to Workbox `globPatterns` (`frontend/vite.config.ts:42`) since all new v2.1 assets are inline SVG + CSS + TS chunks already matched by `**/*.{js,css,html,svg}`. |

---

## Sources

- **Workspace codebase inspection** (`frontend/package.json`, `frontend/vite.config.ts`, `frontend/tailwind.config.js`, `frontend/index.html`, `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/components/CourtCanvas.tsx`, `frontend/src/components/CourtOverlay.tsx`, `frontend/src/components/TopCornerControls.tsx`, `frontend/src/components/CoachingPeekBar.tsx`, `frontend/src/components/LiveCameraModal.tsx`, `frontend/src/components/VideoAnalysisModal.tsx`) — HIGH confidence.
- **Live npm registry check** (`npm view @playwright/test version` -> `1.65.1`, Node runtime check -> `v20.20.2`, existing `frontend/dist/assets` inspection) — HIGH confidence.
- **MDN Web Docs / CSS Values & Units Level 4** (`dvh` dynamic viewport units, `env(safe-area-inset-*)`, `overscroll-behavior`, SVG `vector-effect="non-scaling-stroke"` and `paint-order="stroke"`) — HIGH confidence.

---
*Stack research for: ShuttleCoach SEA v2.1 Mobile UX Overhaul, Visual Redesign & Reliability*
*Researched: 2026-11-20*
