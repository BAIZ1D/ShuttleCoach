---
phase: 20
slug: github-repository-hygiene-pwa-github-pages-deployment-cloud
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-12-11
---

# Phase 20 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `^3.2.4` (jsdom), Playwright `^1.65.2` (Chromium), pytest `>=8.2.0` |
| **Config file** | `frontend/vite.config.ts`, `frontend/playwright.config.ts`, `pyproject.toml` |
| **Quick run command** | `cd frontend && npm test && cd .. && .venv/bin/pytest tests/test_api.py -q` |
| **Full suite command** | `cd frontend && npm run typecheck && npm test && VITE_BASE_PATH=/ShuttleCoach/ npm run build && VITE_BASE_PATH=/ShuttleCoach/ node scripts/check-bundle-budget.mjs --strict && VITE_BASE_PATH=/ShuttleCoach/ npx playwright test && cd .. && .venv/bin/pytest tests/test_api.py tests/test_cv_worker.py -q` |
| **Estimated runtime** | ~12 seconds (unit) / ~90 seconds (full with Playwright) |

---

## Sampling Rate

- **After every task commit:** Run targeted unit test (`npx vitest run <file>` or `.venv/bin/pytest tests/test_api.py -q`)
- **After every plan wave:** Run full frontend + backend suite
- **Before `/gsd-verify-work`:** Full suite + live smoke checks (`D-18`) must be green
- **Max feedback latency:** 30 seconds (unit) / 120 seconds (E2E)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 20-01-01 | 01 | 1 | D-03 | T-20-03 | Path traversal guard preserved in `check-bundle-budget.mjs` after base stripping | build+unit | `cd frontend && VITE_BASE_PATH=/ShuttleCoach/ npm run build && VITE_BASE_PATH=/ShuttleCoach/ node scripts/check-bundle-budget.mjs --strict` | ✅ | ⬜ pending |
| 20-01-02 | 01 | 1 | D-13 | — | Cold-start retry never retries 4xx and aborts cleanly on unmount | unit | `cd frontend && npx vitest run src/api/tier2Client.test.ts src/hooks/useVideoAnalysis.test.ts src/i18n/translations.test.ts` | ✅ | ⬜ pending |
| 20-02-01 | 02 | 1 | D-04, D-05, D-06, D-12 | T-20-01 | Explicit CORS origin allowlist rejects `*` wildcard; allows `https://baiz1d.github.io` | unit | `.venv/bin/pytest tests/test_api.py tests/test_cv_worker.py -q` | ✅ | ⬜ pending |
| 20-02-02 | 02 | 1 | D-11 | T-20-02 | Sync staging bundles only backend runtime files (`src/api/**`, `models/onnx/manifest.json`) without secrets | dry-run | `.venv/bin/python scripts/sync_hf_space.py --stage-only` | ❌ W0 | ⬜ pending |
| 20-03-01 | 03 | 2 | D-02, D-14, D-15, D-16 | T-20-02 | Least-privilege `permissions:` in GitHub Actions workflows; `HF_TOKEN` strictly via `secrets.HF_TOKEN` | static+e2e | `cd frontend && VITE_BASE_PATH=/ShuttleCoach/ npx playwright test` | ✅ | ⬜ pending |
| 20-03-02 | 03 | 2 | D-01, D-07, D-08, D-09, D-10 | T-20-04 | `.planning/` untracked & gitignored; zero stale worktrees; zero >50 MB files; showcase `README.md` has zero `.planning/` links | cli | `git status --short && git ls-files .planning` | ✅ | ⬜ pending |
| 20-04-01 | 04 | 3 | D-17, D-18 | T-20-01 | Live Pages 200, `/ShuttleCoach/` manifest+ONNX resolve, HF `/api/v1/health` ok, CORS preflight succeeds | live-smoke | `/usr/bin/curl` live verification script | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing test infrastructure (`vitest`, `playwright`, `pytest`, `check-bundle-budget.mjs`) covers all phase requirements. Plan 02 creates `scripts/sync_hf_space.py` (with `--stage-only` verification) and Plan 04 runs the live smoke verification script.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Enable GitHub Pages (GitHub Actions source) + create free Gradio HF Space `BA1Z1D/shuttlecoach-api` + optional `HF_TOKEN` secret | D-17 | Requires authenticated browser clicks in GitHub & Hugging Face web UIs | Follow step-by-step walkthrough emitted at Plan 04 checkpoint |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-11
