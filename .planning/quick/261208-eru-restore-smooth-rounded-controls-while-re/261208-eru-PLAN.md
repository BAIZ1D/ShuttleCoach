---
quick_id: 261208-eru
slug: restore-smooth-rounded-controls-while-re
description: Restore smooth rounded controls while removing Quick Coach and Voice Ready badge clutter
date: 2026-12-08
---

# Quick Plan 261208-eru: Restore Smooth Rounded Controls & Remove Badge Clutter

## Objective

Restore the smooth, friendly `rounded-full` interactive controls (top corner playstyle switcher & settings button, Row 4 `Change Shot` / `Reset Rally` buttons, circular close/chevron buttons, and `rounded-2xl` audio banner) while keeping AI-cliché icons (`Zap`, `Dumbbell`, `Sparkles`) completely removed and eliminating the noisy `"Quick Coach"` and `"Voice Ready"` status pills across `CoachingPeekBar`, `SettingsDrawer`, and `LiveCameraDock`.

## Tasks

### Task 1: Restore smooth rounded interactive controls across court chrome, modals, and docks
- **Files:**
  - `frontend/src/components/TopCornerControls.tsx`
  - `frontend/src/App.tsx`
  - `frontend/src/components/CoachingPeekBar.tsx`
  - `frontend/src/components/SettingsDrawer.tsx`
  - `frontend/src/components/RadialStrokeWheel.tsx`
  - `frontend/src/components/DrillPlanModal.tsx`
  - `frontend/src/components/CourtCalibrationModal.tsx`
  - `frontend/src/components/AudioCueBanner.tsx`
  - `frontend/src/components/AudioCueBanner.test.tsx`
- **Action:**
  1. `TopCornerControls.tsx`: Restore `rounded-full` on the playstyle switcher container, playstyle option buttons, and Settings icon button.
  2. `App.tsx`: Restore `rounded-full` on Row 4 `Change Shot` and `Reset Rally` buttons.
  3. `CoachingPeekBar.tsx`: Restore `rounded-full` on the peek-bar chevron button (`h-10 w-10`). Keep `Sparkles` removed.
  4. `SettingsDrawer.tsx`, `RadialStrokeWheel.tsx`, `DrillPlanModal.tsx`, `CourtCalibrationModal.tsx`: Restore `rounded-full` on the circular `X` close buttons. Keep `Zap` and `Dumbbell` removed and keep `#FACC15` removed from `DrillPlanModal`.
  5. `AudioCueBanner.tsx` & `AudioCueBanner.test.tsx`: Restore `rounded-2xl` smooth toast container (clean border, no `border-l-4` boxy look, plain uppercase eyebrow text without pill box).
- **Verify:** `cd frontend && npm run typecheck`
- **Done:** All interactive chrome buttons and modals use smooth rounded geometry with zero AI-cliché icons (`Zap`, `Dumbbell`, `Sparkles`).

### Task 2: Remove "Quick Coach" and "Voice Ready" badge clutter and update affected tests
- **Files:**
  - `frontend/src/components/CoachingPeekBar.tsx`
  - `frontend/src/components/CoachingPeekBar.test.tsx`
  - `frontend/src/components/SettingsDrawer.tsx`
  - `frontend/src/components/SettingsDrawer.test.tsx`
  - `frontend/src/components/LiveCameraDock.tsx`
  - `frontend/src/components/LiveCameraDock.test.tsx`
  - `frontend/src/components/VideoAnalysisDock.tsx`
  - `frontend/src/components/DrillPlanModal.tsx`
- **Action:**
  1. `CoachingPeekBar.tsx`: Remove the `inference-latency-pill` (`"Quick Coach · N ms"`) from the expanded coaching drawer entirely. Only render the tactical alert strip when there is an actual tactical note (`differentialBadgeText`, `has_margin_warning`, or `is_defensive_recovery`), styled as clean inline text/subtle rounded-lg chips (not sharp `rounded` 4px boxes).
  2. `SettingsDrawer.tsx`:
     - Remove `engine-status-pill` (`"Quick Coach"` / `"Ready"`) and `settings-latency-pill` from the top header next to `Settings`. Keep the header clean: just `Settings` title + circular close button. (If `offlineState === 'offline'`, show a quiet inline subtitle under the title or keep the top-right status dot on `TopCornerControls`.)
     - Remove `"Voice Ready"` (`voice-status-pill`) when `voiceStatus === 'ready'` — only render a subtle inline warning note when `voiceStatus !== 'ready'` (`t('settings.voiceUnavailable', language)`).
     - Keep `camera-dock-active-badge`, `video-dock-active-badge`, `calibration-status-badge`, and `settings-weakness-count-badge` as clean inline text (no boxed `rounded border` tags).
  3. `LiveCameraDock.tsx`: Replace `t('settings.voiceReady', language)` on the voice toggle button with `t('settings.voiceCuesOn', language)` / `t('settings.voiceCuesOff', language)` (or when unavailable, `t('settings.voiceUnavailable', language)`) so `"Voice Ready"` never appears in the UI. Style the live status indicator as clean inline dot + text instead of a sharp boxy `rounded` tag.
  4. `VideoAnalysisDock.tsx` & `DrillPlanModal.tsx`: Replace sharp `rounded` (4px) boxes with clean inline text or smooth `rounded-lg` subtle labels.
  5. Update `CoachingPeekBar.test.tsx`, `SettingsDrawer.test.tsx`, and `LiveCameraDock.test.tsx` to assert the decluttered behavior (no `"Quick Coach"` pill in coaching drawer/settings header, no `"Voice Ready"` text when voice is ready, while preserving all functional tests).
- **Verify:**
  - `rg -n "\b(Zap|Dumbbell|Sparkles)\b" frontend/src/ --glob "!*.test.*"` returns 0 matches
  - `cd frontend && npm run typecheck` exits 0
  - `cd frontend && npm run test -- --run` passes 100%
  - `cd frontend && npm run build` passes with `index-*.js` gzipped `<= 200 KB`
- **Done:** Smooth rounded UI restored, `"Quick Coach"` and `"Voice Ready"` clutter eliminated, all tests and build pass.
