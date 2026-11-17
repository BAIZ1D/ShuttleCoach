---
phase: 06
slug: in-browser-onnx-web-integration-offline-caching
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-11-17
---

# Phase 06 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `^3.2.4` + React Testing Library `16.3.3` + `jsdom` |
| **Config file** | `frontend/vite.config.ts` |
| **Quick run command** | `cd frontend && npx vitest run` |
| **Full suite command** | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` |
| **Estimated runtime** | ~12 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd frontend && npx tsc --noEmit && npx vitest run`
- **After every plan wave:** Run `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` + `<= 200KB` main-shell gzipped check + SW precache check
- **Before `/gsd-verify-work`:** Full suite green + `<= 200KB` main-shell budget + Workbox `sw.js` precaching verified
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | OFFLINE-01, OFFLINE-02 | T-06-01 | Finite tensor clamping & `BigInt64Array` bounds | unit | `cd frontend && npx vitest run src/engine/onnxFeatures.test.ts` | ❌ W1 | ⬜ pending |
| 06-01-02 | 01 | 1 | OFFLINE-01, OFFLINE-02 | T-06-02 | Worker coalescing + `MockTacticalPredictor` fallback | unit | `cd frontend && npx vitest run src/engine/onnxPredictor.test.ts` | ❌ W1 | ⬜ pending |
| 06-02-01 | 02 | 2 | OFFLINE-03 | T-06-03 | Self-hosted `.wasm` + `.onnx` precache (`<= 200KB` main shell) | build + unit | `cd frontend && npm run build` + `sw.js` / gzip check | ✅ config | ⬜ pending |
| 06-02-02 | 02 | 2 | OFFLINE-04 | T-06-04 | Static JSX 4-state indicator + latency pill | component | `cd frontend && npx vitest run src/components/SettingsDrawer.test.tsx src/components/CoachingPeekBar.test.tsx src/components/TopCornerControls.test.tsx` | ✅ partial | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real browser Wasm `< 50ms` inference + Airplane Mode offline execution | OFFLINE-01, OFFLINE-02, OFFLINE-03 | `jsdom` does not execute WebAssembly ONNX Runtime or Service Worker CacheStorage | Run `cd frontend && npm run build && npm run preview`, open in Chrome DevTools, verify `Offline Ready` badge, toggle DevTools Network -> Offline, drag pucks and verify `< 50ms` latency pill updates with zero network errors. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 1/2 test files
- [x] Sampling continuity: every task has automated verify
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-17
