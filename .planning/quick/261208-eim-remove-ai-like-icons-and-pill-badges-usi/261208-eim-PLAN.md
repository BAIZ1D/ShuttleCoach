---
phase: quick-261208-eim
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - frontend/src/components/TopCornerControls.tsx
  - frontend/src/App.tsx
  - frontend/src/components/CoachingPeekBar.tsx
  - frontend/src/components/RadialStrokeWheel.tsx
  - frontend/src/components/SettingsDrawer.tsx
  - frontend/src/components/DrillPlanModal.tsx
  - frontend/src/components/LiveCameraDock.tsx
  - frontend/src/components/VideoAnalysisDock.tsx
  - frontend/src/components/AudioCueBanner.tsx
  - frontend/src/components/CourtCalibrationModal.tsx
autonomous: true
requirements: []
must_haves:
  truths:
    - "Zero AI-cliche icons (Zap, Dumbbell, Sparkles) remain anywhere in frontend/src"
    - "Zero rounded-full pill badges, floating pill buttons, or circular close buttons remain; rounded-full is used exclusively for 8-10px status dots, 4px bottom-sheet grabber handles, and the 8px linear progress bar track"
    - "Top playstyle selector uses a grounded native segmented control (rounded-lg track, rounded-md active segment) and Row 4 actions use rounded-lg toolbar buttons"
    - "All existing data-testid, aria-label, role, min-h-[48px] touch targets, 4-language i18n keys, and Green/Dark theme tokens are preserved and all Vitest tests + TypeScript + Vite build pass"
  artifacts:
    - path: "frontend/src/components/TopCornerControls.tsx"
      provides: "Native segmented control playstyle switcher and rounded-lg settings button"
    - path: "frontend/src/App.tsx"
      provides: "Grounded rounded-lg Row 4 mobile toolbar buttons"
    - path: "frontend/src/components/CoachingPeekBar.tsx"
      provides: "Sparkles-free expanded sheet with rectangular 4px broadcast tags and rounded-lg chevron"
    - path: "frontend/src/components/RadialStrokeWheel.tsx"
      provides: "Zap-free Serve Start button and rounded-lg close button"
    - path: "frontend/src/components/SettingsDrawer.tsx"
      provides: "Native settings-row inline status text and 4px rectangular tags, rounded-lg close button"
    - path: "frontend/src/components/DrillPlanModal.tsx"
      provides: "Dumbbell-free header, emerald/slate tokens (no #FACC15), structured rectangular tags, rounded-lg close button"
    - path: "frontend/src/components/LiveCameraDock.tsx"
      provides: "Broadcast-style rounded 4px status tag"
    - path: "frontend/src/components/VideoAnalysisDock.tsx"
      provides: "Broadcast-style rounded 4px sample-mode tag"
    - path: "frontend/src/components/AudioCueBanner.tsx"
      provides: "Left-accented toast banner with rectangular 4px cue label"
    - path: "frontend/src/components/CourtCalibrationModal.tsx"
      provides: "Cohesive rounded-lg close button"
  key_links:
    - from: "frontend/src/components/TopCornerControls.tsx"
      to: "frontend/src/utils/themeTokens.ts"
      via: "getChromeTokens(theme)"
      pattern: "getChromeTokens"
    - from: "frontend/src/components/CoachingPeekBar.tsx"
      to: "frontend/src/utils/themeTokens.ts"
      via: "getChromeTokens(theme) and getOfflinePillClass(offlineState, theme)"
      pattern: "getOfflinePillClass"
---

<objective>
Remove all AI-cliche icons (`Zap`, `Dumbbell`, `Sparkles`) and `rounded-full` pill badges / floating pill buttons across the ShuttleCoach SEA frontend, replacing them with tried-and-tested mobile sports and utility app patterns (iOS/Android segmented controls, grounded `rounded-lg` toolbar buttons, broadcast-style `rounded` 4px rectangular tags, and native settings-row inline status labels).

Purpose: Deliver crisp, authentic mobile sports coaching chrome without AI-generated visual tropes while preserving every accessibility, touch-target, theming, i18n, and test contract.
Output: 10 updated frontend component/app files passing TypeScript, Vitest, and Vite production build.
</objective>

<execution_context>
@$HOME/.gemini/get-shit-done/workflows/execute-plan.md
@$HOME/.gemini/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@frontend/src/utils/themeTokens.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Replace pills and AI icons in core court chrome and bottom sheets</name>
  <files>
    frontend/src/components/TopCornerControls.tsx
    frontend/src/App.tsx
    frontend/src/components/CoachingPeekBar.tsx
    frontend/src/components/RadialStrokeWheel.tsx
  </files>
  <action>
1. **`frontend/src/components/TopCornerControls.tsx`**:
   - Replace the playstyle `role="group"` container `rounded-full` pill with a native segmented control track: `rounded-lg border p-1 shadow-sm backdrop-blur ${chrome.surfacePill}` (keep `min-h-[48px]`, `gap-1`, `aria-label`).
   - Replace each persona `<button>` (`data-testid="persona-pill-${item}"` — keep exact testid!) `rounded-full` with `rounded-md` while keeping `min-h-[40px]`.
   - Replace the top-right Settings `<button>` `rounded-full` with `rounded-lg` (`shadow-sm`), preserving `min-h-[48px] min-w-[48px]`, `aria-label`, and keeping the `h-2.5 w-2.5 rounded-full` `status-dot`.

2. **`frontend/src/App.tsx`**:
   - In Row 4 (`data-testid="court-action-strip"`), replace `rounded-full` and `shadow-lg` on both the `Change Shot` button (line 180) and the `Reset Rally` button (line 197) with grounded mobile toolbar styling: `rounded-lg` and `shadow-sm`. Keep `min-h-[48px]`, `Crosshair` and `RotateCcw` icons, `chrome.surfacePill`, `actionPillHover`, and `chrome.focusRing`.

3. **`frontend/src/components/CoachingPeekBar.tsx`**:
   - Remove `Sparkles` from the `lucide-react` import and remove `<Sparkles ... />` from the differential badge.
   - Change the peek-bar chevron button wrapper (line 140) from `rounded-full` to `rounded-lg`.
   - Keep `rounded-full` ONLY on the three `h-1 w-10` grabber bars (lines 169, 177, 205) and the `h-2 w-2` status dot (line 226).
   - In the expanded drawer metadata strip (lines 216-255), replace all four `rounded-full` pill badges with crisp broadcast-style `rounded` (4px) rectangular micro-tags (`px-2 py-0.5 text-xs font-semibold`):
     - `data-testid="inference-latency-pill"`: `inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold tabular-nums ${getOfflinePillClass(offlineState, theme)}`.
     - `differentialBadgeText`: `inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${chrome.goldBadge}` (plain text, no icon).
     - `activeCandidate.has_margin_warning`: `inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold ${chrome.warningBadge}` (keep `AlertTriangle`).
     - `activeCandidate.is_defensive_recovery`: `inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold ${chrome.recoveryBadge}` (keep `Navigation`).

4. **`frontend/src/components/RadialStrokeWheel.tsx`**:
   - Remove `Zap` from the `lucide-react` import and remove `<Zap ... />` from the `stroke-option-10` (Serve Start) button, leaving clean centered typography.
   - Change the close button (line 84) from `rounded-full` to `rounded-lg`.
  </action>
  <verify>
    <automated>rg -n "Zap|Sparkles" frontend/src/components/CoachingPeekBar.tsx frontend/src/components/RadialStrokeWheel.tsx; test $? -eq 1 && cd frontend && npx tsc --noEmit</automated>
  </verify>
  <done>
    TopCornerControls renders a segmented control (`rounded-lg` + `rounded-md`) and `rounded-lg` settings button; App Row 4 buttons are `rounded-lg`; CoachingPeekBar has no `Sparkles`, `rounded-lg` chevron, and `rounded` 4px status tags; RadialStrokeWheel has no `Zap` and a `rounded-lg` close button; `tsc --noEmit` passes.
  </done>
</task>

<task type="auto">
  <name>Task 2: Convert SettingsDrawer status pills to native settings-row labels and crisp tags</name>
  <files>
    frontend/src/components/SettingsDrawer.tsx
  </files>
  <action>
Update `frontend/src/components/SettingsDrawer.tsx` to eliminate all `rounded-full` pill bubbles and circular close button while preserving every `data-testid`, `aria-label`, `min-h-[48px]` touch target, and Green/Dark theme contrast:
1. Close button (line 157): change `rounded-full` to `rounded-lg`.
2. Header status & latency tags (lines 138-151):
   - `data-testid="engine-status-pill"`: change `rounded-full` to `rounded` (`border px-2 py-0.5 text-xs font-semibold`).
   - `data-testid="settings-latency-pill"`: change `rounded-full` to `rounded` (`border px-2 py-0.5 text-xs font-semibold tabular-nums`).
3. Voice status row (`data-testid="voice-status-pill"`, lines 396-405): replace `rounded-full border` pill bubble with native settings-row inline status text (`inline-flex items-center gap-1.5 text-xs font-semibold` + an `h-2 w-2 rounded-full` status dot, emerald for `ready`, amber for unavailable, respecting `isDark`).
4. Online sync model version (lines 439-447): change `rounded-full` to `rounded` (`border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${readyBadgeClass}`).
5. Live camera active & calibration status (lines 473-491):
   - `data-testid="camera-dock-active-badge"`: change `rounded-full` to broadcast `rounded` (`border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${readyBadgeClass}`).
   - `data-testid="calibration-status-badge"`: replace `rounded-full border` pill bubble with native inline status text (`inline-flex items-center gap-1.5 text-[11px] font-semibold` + `h-2 w-2 rounded-full` dot — emerald when `isCalibrated`, muted slate when not).
6. Practice drills logged count (`data-testid="settings-weakness-count-badge"`, lines 521-527): change `rounded-full` to `rounded` (`border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${chrome.goldBadge}`).
7. Match video active badge (`data-testid="video-dock-active-badge"`, lines 549-555): change `rounded-full` to broadcast `rounded` (`border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${readyBadgeClass}`).
  </action>
  <verify>
    <automated>rg -n "rounded-full" frontend/src/components/SettingsDrawer.tsx | grep -v "h-2 w-2"; test $? -eq 1 && cd frontend && npx tsc --noEmit</automated>
  </verify>
  <done>
    SettingsDrawer has zero `rounded-full` pills or circular buttons (only 8px `h-2 w-2` inline status dots), all `data-testid` attributes remain intact, and `tsc --noEmit` passes.
  </done>
</task>

<task type="auto">
  <name>Task 3: Clean up modals, media docks, and audio cue banner and run full verification</name>
  <files>
    frontend/src/components/DrillPlanModal.tsx
    frontend/src/components/LiveCameraDock.tsx
    frontend/src/components/VideoAnalysisDock.tsx
    frontend/src/components/AudioCueBanner.tsx
    frontend/src/components/CourtCalibrationModal.tsx
  </files>
  <action>
1. **`frontend/src/components/DrillPlanModal.tsx`**:
   - Remove `Dumbbell` from `lucide-react` import and remove `<Dumbbell ... />` from the modal header, leaving clean `<h2>` typography.
   - Replace legacy `#FACC15` / `yellow-300` classes with cohesive emerald/slate tokens:
     - Close button (line 68): `rounded-lg` and `focus-visible:ring-emerald-400`.
     - Week selector active button (line 128): `border-emerald-500 bg-emerald-500/15 text-emerald-300` (and `rounded-lg` for week buttons).
     - `Start in Drill Mode` button (line 195): `bg-emerald-500 text-slate-950 hover:bg-emerald-400` (`rounded-lg`).
   - Replace all three `rounded-full` pills:
     - `data-testid="weakness-total-badge"` (line 83): `rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-300`.
     - Hotspot tags (line 104): `rounded-md border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200`.
     - Volume/sets rep badge (line 168): `rounded border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-sky-300`.

2. **`frontend/src/components/LiveCameraDock.tsx`**:
   - Update `data-testid="live-radar-status-pill"` (line 301) from `rounded-full` to broadcast-style `rounded border px-2 py-0.5 text-xs font-semibold tracking-wide` (preserving `inline-flex flex-wrap items-center gap-1.5` and `${badgeClassName}`).

3. **`frontend/src/components/VideoAnalysisDock.tsx`**:
   - Update the sample-mode badge (line 186) from `rounded-full` to broadcast-style `rounded border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${chrome.goldBadge}`.
   - Keep `rounded-full` on the `h-2` progress bar track (line 325).

4. **`frontend/src/components/AudioCueBanner.tsx`**:
   - Update the outer toast container (line 33) to `rounded-xl border border-l-4` (preserving `${chrome.toastSurface}`, positioning, `role="status"`, `aria-live="polite"`, `data-testid="audio-cue-banner"`).
   - Replace `rounded-full` on the cue label span (line 36) with crisp rectangular `rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${chrome.toastBadge}`.

5. **`frontend/src/components/CourtCalibrationModal.tsx`**:
   - Update the close button (line 227) from `rounded-full` to `rounded-lg`.

6. **Full verification**:
   - Confirm zero matches for `Zap|Dumbbell|Sparkles` across `frontend/src`.
   - Confirm `rounded-full` in `frontend/src` appears ONLY on status dots (`h-2 w-2`, `h-2.5 w-2.5`), grabber handles (`h-1 w-10`), and the linear progress track (`h-2`).
   - Run `cd frontend && npx tsc --noEmit && npm test -- --run && npm run build`.
  </action>
  <verify>
    <automated>rg -n "Zap|Dumbbell|Sparkles" frontend/src; test $? -eq 1 && cd frontend && npx tsc --noEmit && npm test -- --run && npm run build</automated>
  </verify>
  <done>
    All 10 files updated, zero AI-cliche icons (`Zap`, `Dumbbell`, `Sparkles`) remain, zero pill badges or circular close buttons remain, and TypeScript, Vitest, and Vite production build all pass cleanly.
  </done>
</task>

</tasks>

<verification>
- `rg -n "Zap|Dumbbell|Sparkles" frontend/src` exits 1 (zero matches).
- `rg -n "rounded-full" frontend/src` returns only allowed micro-elements (status dots, sheet grabber bars, progress bar track).
- `cd frontend && npx tsc --noEmit && npm test -- --run && npm run build` exits 0 with all tests green.
</verification>

<success_criteria>
- All AI-like icons (`Zap`, `Dumbbell`, `Sparkles`) and pill badges/floating pills (`rounded-full`) are replaced across all 10 files with grounded mobile sports/utility UI patterns.
- No regressions in accessibility (`aria-label`, `role`, `aria-pressed`), touch targets (`min-h-[48px]`), Green/Dark themes, 4-language i18n, or Vitest/build checks.
</success_criteria>

<output>
After completion, create `.planning/quick/261208-eim-remove-ai-like-icons-and-pill-badges-usi/261208-eim-SUMMARY.md`
</output>
