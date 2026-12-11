# Phase 20: GitHub Repository Hygiene, PWA GitHub Pages Deployment & Cloud Backend Hosting - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-11
**Phase:** 20-github-repository-hygiene-pwa-github-pages-deployment-cloud-
**Areas discussed:** Public Repo Content & README, HF Space Sync & Cold-Start UX, CI Gates & Pages Deploy Pipeline, Manual Setup & Live Verification Handoff

---

## Public Repo Content & README

### Q1: How should `.planning/` be handled in the public `BAIZ1D/ShuttleCoach` repository?

| Option | Description | Selected |
|--------|-------------|----------|
| Keep `.planning/` tracked & commit the cleanup | Preserves engineering history and GSD continuity, committing archived phase deletions cleanly | |
| Untrack & gitignore `.planning/` | Keep the public repo strictly source code, models, and `docs/` (local-only planning) | ✓ |
| You decide | Let the agent choose the cleanest approach for GSD + public repo | |

**User's choice:** Untrack & gitignore `.planning/`
**Notes:** Planning artifacts stay intact locally while the public GitHub repo stays focused on application code, models, and documentation.

### Q2: How should the root `README.md` be prepared for the public GitHub repository?

| Option | Description | Selected |
|--------|-------------|----------|
| Full portfolio showcase README | Live demo link, HF API badge, architecture overview, local dev setup (port `6251` + Vite), and UN SDG 4/10 impact | ✓ |
| Concise developer README | Short overview, live links, and local run commands only | |
| Keep existing README as-is | Minimal link updates only | |

**User's choice:** Full portfolio showcase README

### Q3: Which ML model and data artifacts should stay tracked in the public GitHub repo?

| Option | Description | Selected |
|--------|-------------|----------|
| Track runtime ONNX models & manifests only | Keep `frontend/public/models/` and `models/onnx/` tracked; gitignore `data/processed/` and bulky training weights | |
| Track all `models/` and `data/processed/` | Keep all trained checkpoints and processed data in the repo (all are `<50 MB`) | ✓ |
| You decide | Inspect sizes and keep only what runtime & reproducibility need | |

**User's choice:** Track all `models/` and `data/processed/`

---

## HF Space Sync & Cold-Start UX

### Q1: How should the Hugging Face Space (`BA1Z1D/shuttlecoach-api`) be deployed and kept in sync?

| Option | Description | Selected |
|--------|-------------|----------|
| Automated GitHub Actions sync + manual fallback script | Sync backend files to `BA1Z1D/shuttlecoach-api` on push to `main` when `HF_TOKEN` is set, with a manual push fallback | ✓ |
| Manual push script only | Push to HF Space via a local script/CLI without storing `HF_TOKEN` in GitHub Actions | |
| You decide | Pick the most reliable low-friction sync mechanism | |

**User's choice:** Automated GitHub Actions sync + manual fallback script

### Q2: What should the Gradio landing page at `/` on `BA1Z1D/shuttlecoach-api` show?

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal status & links page | Shows service status, model version, link to live PWA, and `/docs` Swagger link; keeps cold-start fast | ✓ |
| Interactive video upload tester | Adds a Gradio video upload widget directly on the Space page to test clip analysis standalone | |
| You decide | Keep the Space root lightweight and focused on API reliability | |

**User's choice:** Minimal status & links page

### Q3: Free HF Spaces sleep after 48h inactivity (~15–30s cold start). How should the PWA handle wake-up during video upload?

| Option | Description | Selected |
|--------|-------------|----------|
| Friendly wake-up retry & status message | Show localized `"Waking up cloud analyzer…"` message (`EN`/`ID`/`MS`/`TH`) and auto-retry on 503/timeout up to ~45s before failing | ✓ |
| Keep current `tier2Client.ts` behavior | No cold-start UI changes; user retries manually if the Space was sleeping | |
| You decide | Handle cold-start cleanly within the `<= 200 KB` bundle budget | |

**User's choice:** Friendly wake-up retry & status message

---

## CI Gates & Pages Deploy Pipeline

### Q1: What quality gates should `.github/workflows/deploy-pages.yml` run before deploying to GitHub Pages?

| Option | Description | Selected |
|--------|-------------|----------|
| Fast pre-deploy gates | Run TypeScript typecheck, Vitest unit tests, Pages build (`VITE_BASE_PATH=/ShuttleCoach/`), and `<=200 KB` bundle budget check before deploy (~1-2 min) | |
| Full suite including Playwright E2E | Also run Chromium multi-viewport Playwright suite in CI before every deploy (~4-6 min) | ✓ |
| Build & deploy only | Fastest deploy on push; keep tests local | |

**User's choice:** Full suite including Playwright E2E

### Q2: Should GitHub Actions also run Python backend tests (`pytest`) before syncing to Hugging Face Spaces?

| Option | Description | Selected |
|--------|-------------|----------|
| Run `pytest` in GitHub Actions before HF Space sync | Catch FastAPI & OpenCV pipeline regressions in CI before pushing to `BA1Z1D/shuttlecoach-api` | ✓ |
| Frontend CI only | Keep `pytest` local to avoid Python/OpenCV install time in GitHub Actions | |
| You decide | Balance CI speed and safety | |

**User's choice:** Run `pytest` in GitHub Actions before HF Space sync

### Q3: How should `.github/workflows/deploy-pages.yml` resolve `VITE_API_BASE_URL`?

| Option | Description | Selected |
|--------|-------------|----------|
| Default to `https://ba1z1d-shuttlecoach-api.hf.space` with `vars.VITE_API_BASE_URL` override | Works out-of-the-box on first Pages deploy, still overridable in GitHub Settings | ✓ |
| Require `vars.VITE_API_BASE_URL` manually | Leave empty (offline-only) unless explicitly configured in GitHub repository variables | |
| You decide | Pick the cleanest zero-friction default | |

**User's choice:** Default to `https://ba1z1d-shuttlecoach-api.hf.space` with `vars.VITE_API_BASE_URL` override

---

## Manual Setup & Live Verification Handoff

### Q1: How should Phase 20 execution handle the manual GitHub Pages & Hugging Face Space setup clicks?

| Option | Description | Selected |
|--------|-------------|----------|
| Interactive checkpoint mid-execution + live verification | Push repo & workflows, pause with exact click-by-click HF/GitHub walkthrough, then verify live Pages + HF Space end-to-end | ✓ |
| Ship all files & walkthrough doc without pausing | Verify locally during execution; user completes HF/GitHub clicks afterward | |
| You decide | Follow standard GSD checkpoint flow | |

**User's choice:** Interactive checkpoint mid-execution + live verification
**Notes:** User also explicitly confirmed the GitHub remote URL: `https://github.com/BAIZ1D/ShuttleCoach.git`.

### Q2: Once GitHub Pages and the HF Space are live, what automated verification checks should the final step run?

| Option | Description | Selected |
|--------|-------------|----------|
| End-to-end live smoke check | Verify live Pages load, `/ShuttleCoach/` manifest/ONNX asset paths, HF Space `/api/v1/health`, and CORS preflight from `https://baiz1d.github.io` | ✓ |
| Basic HTTP 200 health checks only | Verify both live URLs return 200 OK | |
| You decide | Run thorough non-destructive live verification | |

**User's choice:** End-to-end live smoke check

---

## the agent's Discretion

- Exact file layout of the HF Space staging/sync helper script and CI dependency caching (npm/Playwright/uv caches).
- Exact localized wording of the `"Waking up cloud analyzer…"` message in `ID`, `MS`, and `TH` matching the Phase 16 plain-language coaching tone.

## Deferred Ideas

None — discussion stayed within phase scope.
