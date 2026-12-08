---
quick_id: 261208-eru
slug: restore-smooth-rounded-controls-while-re
description: Restore smooth rounded controls while removing Quick Coach and Voice Ready badge clutter
date: 2026-12-08
status: complete
commits:
  - 4c78708
  - 0d5a347
---

# Quick Task 261208-eru Summary

## What Changed

### Task 1: Restore smooth rounded interactive controls (`4c78708`)
- **`TopCornerControls.tsx`**: Restored `rounded-full` geometry on the playstyle segmented control container, playstyle option buttons, and top-right Settings icon button.
- **`App.tsx`**: Restored `rounded-full` on Row 4 `Change Shot` and `Reset Rally` action strip buttons.
- **`CoachingPeekBar.tsx`**: Restored `rounded-full` on the `h-10 w-10` expand/collapse chevron button while keeping `Sparkles` removed.
- **`SettingsDrawer.tsx`, `RadialStrokeWheel.tsx`, `DrillPlanModal.tsx`, `CourtCalibrationModal.tsx`**: Restored `rounded-full` on all circular `X` close buttons while keeping `Zap`, `Dumbbell`, and `#FACC15` removed.
- **`AudioCueBanner.tsx` & `AudioCueBanner.test.tsx`**: Restored the smooth `rounded-2xl` toast container (removing boxy `border-l-4`) with plain uppercase eyebrow text (no pill box) and updated the unit test assertions.

### Task 2: Remove `"Quick Coach"` and `"Voice Ready"` badge clutter (`0d5a347`)
- **`CoachingPeekBar.tsx`**: Removed `inference-latency-pill` (`"Quick Coach · N ms"`) from the expanded drawer, kept `CoachingPeekBarProps` backwards-compatible, and gated `tactical-alert-strip` so it only renders when an actual tactical note (`differentialBadgeText`, `has_margin_warning`, or `is_defensive_recovery`) exists using smooth `rounded-lg` chips.
- **`SettingsDrawer.tsx`**: Removed `engine-status-pill` and `settings-latency-pill` from the top header (showing a quiet `offline-mode-subtitle` only when `offlineState === 'offline'`), hid `voice-status-pill` / `"Voice Ready"` whenever `voiceStatus === 'ready'` (rendering only an inline warning when unavailable), and converted `camera-dock-active-badge`, `video-dock-active-badge`, `settings-weakness-count-badge`, and sync version tags to clean inline text/dot indicators.
- **`LiveCameraDock.tsx`**: Removed `"Voice Ready"` text when `voiceStatus === 'ready'` (leaving the voice toggle button's `Voice Cues: On/Off` label and rendering `voiceUnavailable` only when unavailable), and replaced the boxy `live-radar-status-pill` border tag with a clean inline status dot + text readout.
- **`VideoAnalysisDock.tsx` & `DrillPlanModal.tsx`**: Replaced sharp `rounded` (4px) boxes with smooth `rounded-lg` labels or clean inline text (`volumeSets`).
- **`CoachingPeekBar.test.tsx`, `SettingsDrawer.test.tsx`, `LiveCameraDock.test.tsx`**: Updated test assertions to verify the decluttered UI while preserving all functional coverage.

## Verification Results

1. **AI-cliché icon check** (`rg -n "\b(Zap|Dumbbell|Sparkles)\b" frontend/src/ --glob "!*.test.*"`): **0 matches** (PASS)
2. **TypeScript typecheck** (`cd frontend && npm run typecheck`): **exit 0** (PASS)
3. **Unit test suite** (`cd frontend && npm run test -- --run`): **33 passed (33 test files), 197 passed (197 tests)** (PASS)
4. **Production build** (`cd frontend && npm run build`): **PASS** — `dist/assets/index-E0CGajA9.js` = `365.56 kB` (`107.56 kB` gzipped, well within `<= 200 KB` budget)
