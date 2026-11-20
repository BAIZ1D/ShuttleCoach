---
phase: 14
slug: codebase-reliability-fixes-zero-clipping-mobile-shell
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-11-20
---

# Phase 14 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `3.2.4` + `@testing-library/react` `16.3.0` + `jsdom` `25.0.1` |
| **Config file** | `frontend/vite.config.ts` (`test` block: `environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`, `globals: true`) |
| **Quick run command** | `cd frontend && npx vitest run src/drills/drillGenerator.test.ts src/hooks/useTacticalBoard.test.ts src/hooks/useLivePerception.test.ts` |
| **Full suite command** | `cd frontend && npm test && npm run typecheck && npm run build` |
| **Estimated runtime** | ~8 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd frontend && npx vitest run <affected-test-files> && npm run typecheck`
- **After every plan wave:** Run `cd frontend && npm test && npm run typecheck`
- **Before `/gsd-verify-work`:** Full suite (`cd frontend && npm test && npm run typecheck && npm run build`) must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 14-01-01 | 01 | 1 | `FIX-01` | T-14-01 | Closed-set stroke codes `0..9` aligned with `policy_config.json` across `en/id/ms/th` | unit | `cd frontend && npx vitest run src/drills/drillGenerator.test.ts src/components/DrillPlanModal.test.tsx` | ✅ | ⬜ pending |
| 14-01-02 | 01 | 1 | `FIX-02`, `FIX-03` | T-14-02 | Atomic `applyRadarUpdate` preserves distinct player/shuttle coords; `600 ms` trailing debounce prevents `localStorage` DoS on 60Hz drag | unit | `cd frontend && npx vitest run src/hooks/useTacticalBoard.test.ts src/hooks/useLivePerception.test.ts` | ❌ W0 (`useTacticalBoard.test.ts`) / ✅ | ⬜ pending |
| 14-02-01 | 02 | 1 | `FIX-04`, `LAY-01` | — | 4-row `100dvh` flex shell with zero duplicate `"Change Shot"`, zero `"AUDIO-01"`, zero `"Test v2 Staging Handshake"` | component | `cd frontend && npx vitest run src/App.test.tsx src/components/CourtCanvas.test.tsx src/components/DrillPlanModal.test.tsx src/components/SettingsDrawer.test.tsx src/components/TopCornerControls.test.tsx` | ❌ W0 (`App.test.tsx`) / ✅ | ⬜ pending |
| 14-03-01 | 03 | 2 | `LAY-02`, `LAY-03` | — | 360px zero-overflow modals/sheets/steppers/banner, `16px` (`text-base`) on `<select>`, `user-scalable=no` removed, drag-handle-only swipe, `AudioCueBanner` at `z-[70]` | component | `cd frontend && npx vitest run src/components/RadialStrokeWheel.test.tsx src/components/CourtCalibrationModal.test.tsx src/components/SettingsDrawer.test.tsx src/components/LiveCameraModal.test.tsx src/components/AudioCueBanner.test.tsx src/components/CoachingPeekBar.test.tsx` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `frontend/src/hooks/useTacticalBoard.test.ts` — covers `FIX-02` (atomic `applyRadarUpdate`) and `FIX-03` (`>= 600 ms` debounced `recordWeakness()` under 60Hz updates + timer cleanup on reset/unmount)
- [ ] `frontend/src/App.test.tsx` — covers `FIX-04` (single `"Change Shot"`, zero `court-stroke-trigger`, zero `"Test v2 Staging Handshake"`, zero `"AUDIO-01"`) and `LAY-01` (4-row `h-[100dvh]` shell structure, Row 2 `media-dock-slot`, Row 3 `court-stage`, Row 4 `court-action-strip` + `coaching-peek-bar`)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual zero-clipping & zero horizontal scroll on `360×640`, `390×844`, `428×926` with simulated iOS safe-area insets | `LAY-01`, `LAY-02` | `jsdom` does not compute real CSS layout geometry or `env(safe-area-inset-*)` rendering | Open PWA in Chrome DevTools responsive mode at `360×640`, `390×844`, and `428×926`; verify all 4 rows fit in `100dvh` with `scrollWidth <= innerWidth` and open shot sheet, calibration modal, settings drawer, and audio banner |
| iOS Safari `<select>` focus does not auto-zoom & sheet body scroll does not collapse `CoachingPeekBar` | `LAY-03` | Native Safari viewport zoom and touch momentum scrolling require real touch/mobile browser | Focus language/camera `<select>` on iOS Safari / WebKit simulator and scroll expanded `CoachingPeekBar` body |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
