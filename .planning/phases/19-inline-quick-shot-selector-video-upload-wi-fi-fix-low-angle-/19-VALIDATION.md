---
phase: 19
slug: inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-12-08
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.2.4 (frontend unit), Playwright 1.65.2 (multi-viewport E2E), pytest 8.2+ (backend API & OpenCV CV worker) |
| **Config file** | `frontend/vite.config.ts`, `frontend/playwright.config.ts`, `pyproject.toml` |
| **Quick run command** | `cd frontend && npm test` / `uv run pytest -v tests/test_api.py tests/test_cv_worker.py` |
| **Full suite command** | `cd frontend && npm run typecheck && npm test && npm run build && node scripts/check-bundle-budget.mjs --strict && npm run test:e2e && cd .. && uv run pytest -v` |
| **Estimated runtime** | ~90 seconds (full suite including 256-state Playwright matrix) |

---

## Sampling Rate

- **After every task commit:** Run the targeted Vitest or pytest suite for modified files (`cd frontend && npm test` or `uv run pytest -v`)
- **After every plan wave:** Run `cd frontend && npm run typecheck && npm test && npm run build && node scripts/check-bundle-budget.mjs --strict` and `uv run pytest -v`
- **Before `/gsd-verify-work`:** Full suite (Vitest + TypeScript + strict bundle budget + Playwright 256-state E2E + pytest) must be 100% green
- **Max feedback latency:** 20 seconds (unit tests)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 19-01-01 | 01 | 1 | UX-19-01 | — | N/A | unit | `cd frontend && npx vitest run src/components/InlineQuickShotStrip.test.tsx src/App.test.tsx` | ❌ W0 | ⬜ pending |
| 19-01-02 | 01 | 1 | QA-19-01 | T-19-01 | Bundle-budget script rejects empty entry parse and catches modulepreload leaks; safe-area modal bounds intact | build+unit | `cd frontend && npm run build && node scripts/check-bundle-budget.mjs --strict` | ✅ | ⬜ pending |
| 19-02-01 | 02 | 1 | CV-19-01 | T-19-02 | Proxy restricted to `/api` → loopback `127.0.0.1:8000`; Workbox excludes `/api/*`; structured errors leak no stack traces or jargon | unit | `cd frontend && npx vitest run src/api/tier2Client.test.ts src/hooks/useVideoAnalysis.test.ts src/components/VideoAnalysisDock.test.tsx` | ✅ | ⬜ pending |
| 19-02-02 | 02 | 1 | CV-19-02 | — | Y-axis flip in `PersistentMediaDockHost` maps top-down `VideoTimelineEvent` cleanly into bottom-up TacticalBoard bounds | unit | `cd frontend && npx vitest run src/components/PersistentMediaDockHost.test.tsx` | ✅ | ⬜ pending |
| 19-03-01 | 03 | 1 | CV-19-02 | T-19-03 | `camera_angle` validated by Pydantic Literal (`extra="forbid"`); OpenCV worker caps frames (`1800`) and downscales (`360px`) with `try/finally` temp-file cleanup | unit+cv | `uv run pytest -v tests/test_cv_worker.py tests/test_api.py` | ❌ W0 | ⬜ pending |
| 19-04-01 | 04 | 2 | UX-19-01, QA-19-01 | — | Full 256-state Playwright layout, dock persistence, and 4-language zero-jargon sweeps pass | e2e | `cd frontend && npm run test:e2e` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `frontend/src/components/InlineQuickShotStrip.test.tsx` — unit tests for frequency ordering, 1-tap selection, `aria-pressed`, 4-language labels, `"All"` sheet trigger, and `scrollIntoView` guard (`UX-19-01`)
- [ ] `tests/test_cv_worker.py` — synthetic 16:9 and 9:16 behind-baseline low-angle OpenCV video tests verifying full-depth front/mid/back projection, sideline ROI suppression, `camera_angle` presets, explicit 4-point calibration, 12–15 shot cap, and graceful fallback (`CV-19-02`)
- [ ] `uv add opencv-python-headless` — install headless OpenCV into project venv so `cv_worker.py` runs real CV instead of silent fallback (`CV-19-02`)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real smartphone behind-baseline video upload over LAN Wi-Fi (`npm run preview:lan` + FastAPI) | CV-19-01, CV-19-02 | Requires physical phone camera footage & live LAN Wi-Fi | Start FastAPI (`uv run uvicorn src.api.main:app --host 127.0.0.1 --port 8000`) and `cd frontend && npm run preview:lan`, upload a real court-level MP4 clip from phone, verify upload succeeds and rally stepper moves both pucks across front/mid/back court |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 20s (unit)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-08
