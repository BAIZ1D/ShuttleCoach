---
phase: 17
slug: persistent-collapsible-split-mini-player-media-dock
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-12-08
---

# Phase 17 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `3.2.4` (`3.2.7` resolved) + `@testing-library/react` `16.3.0` + `jsdom` `25.0.1` |
| **Config file** | `frontend/vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`, `globals: true`) |
| **Quick run command** | `cd frontend && npm run test -- --run src/hooks/useMediaDockController.test.ts src/hooks/useVideoAnalysis.test.ts src/components/PersistentMediaDockHost.test.tsx src/components/LiveCameraDock.test.tsx src/components/VideoAnalysisDock.test.tsx src/App.test.tsx` |
| **Full suite command** | `cd frontend && npm run typecheck && npm run test && npm run build` |
| **Estimated runtime** | ~12 seconds (quick) / ~25 seconds (full + build) |

---

## Sampling Rate

- **After every task commit:** Run targeted Vitest suite on modified hooks/components (`< 15s`)
- **After every plan wave:** Run `cd frontend && npm run typecheck && npm run test`
- **Before `/gsd-verify-work`:** Full suite must be green (`typecheck` + all Vitest suites + `npm run build` verifying `index-*.js <= 200 KB` gzipped and `vision_bundle-*.js` stays lazy)
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 17-01-01 | 01 | 1 | DOCK-01 | T-17-01 | `useMediaDockController` enforces single active mode and never statically imports perception/video modules | unit | `cd frontend && npm run test -- --run src/hooks/useMediaDockController.test.ts` | ❌ W0 | ⬜ pending |
| 17-01-02 | 01 | 1 | DOCK-03 | T-17-02 | `useVideoAnalysis` validates `.mp4`/`.mov` & `<= 50 MB` before network calls, auto-loads Shot 1, preserves timeline, cancels only on Close | unit | `cd frontend && npm run test -- --run src/hooks/useVideoAnalysis.test.ts` | ❌ W0 | ⬜ pending |
| 17-02-01 | 02 | 2 | DOCK-02 | T-17-01 | `LiveCameraDock` keeps single `<video playsInline muted>` DOM node (`Object.is`), stops all `MediaStreamTrack`s on Stop/unmount, hot-applies `homography` | unit | `cd frontend && npm run test -- --run src/components/LiveCameraDock.test.tsx` | ❌ W0 | ⬜ pending |
| 17-02-02 | 02 | 2 | DOCK-03 | T-17-03 | `VideoAnalysisDock` renders `~56px` `< Prev \| Shot N/M \| Next >` stepper, renders filenames as React text nodes (no raw HTML), keeps upload alive on minimize | unit | `cd frontend && npm run test -- --run src/components/VideoAnalysisDock.test.tsx` | ❌ W0 | ⬜ pending |
| 17-03-01 | 03 | 3 | DOCK-01, DOCK-02, DOCK-03 | T-17-01 | `PersistentMediaDockHost` + `App.tsx` Row 2 integration, `Suspense` loading strip, `SettingsDrawer` active badge, `index-*.js <= 200 KB` gzipped | integration + build | `cd frontend && npm run test -- --run src/components/PersistentMediaDockHost.test.tsx src/App.test.tsx src/components/SettingsDrawer.test.tsx src/i18n/translations.test.ts && npm run build` | ✅ partial / ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `frontend/src/hooks/useMediaDockController.test.ts` — covers `DOCK-01` controller state transitions, single-mode mutual exclusion, and Drill Mode launch params
- [ ] `frontend/src/hooks/useVideoAnalysis.test.ts` — covers `DOCK-03` file validation, chunked upload, polling, auto-load Shot 1, stepper navigation, and cancel-on-close
- [ ] `frontend/src/components/PersistentMediaDockHost.test.tsx` — covers `DOCK-01`/`DOCK-02`/`DOCK-03` mode-switch cleanup, single `<video>` DOM identity across minimize/expand, and reactive homography hot-apply
- [ ] `frontend/src/components/LiveCameraDock.test.tsx` — migrated from `LiveCameraModal.test.tsx` + mini-player/auto-minimize/Drill Mode tests
- [ ] `frontend/src/components/VideoAnalysisDock.test.tsx` — migrated from `VideoAnalysisModal.test.tsx` + rally stepper & minimize-during-upload tests

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real smartphone camera `MediaStream` survival across minimize/expand on iOS Safari & Android Chrome | DOCK-02 | jsdom mocks `getUserMedia` and `<video>` playback; real mobile WebKit/Chromium autoplay & track policies require physical device testing (also covered by Phase 18 Playwright fake-stream E2E + Real-Device QA Protocol) | Open app on phone over LAN HTTPS, start Live Camera, tap Minimize, verify live thumbnail continues updating and court radar moves without black frame, then tap Stop and verify OS camera indicator turns off |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
