# Phase 20: GitHub Repository Hygiene, PWA GitHub Pages Deployment & Cloud Backend Hosting - Context

**Gathered:** 2026-12-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Clean and publish the ShuttleCoach SEA repository to GitHub (`https://github.com/BAIZ1D/ShuttleCoach.git`), deploy the offline-first PWA to GitHub Pages (`https://baiz1d.github.io/ShuttleCoach/`), host the Tier-2 FastAPI + OpenCV video analysis backend on Hugging Face Spaces (`BA1Z1D/shuttlecoach-api` → `https://ba1z1d-shuttlecoach-api.hf.space`), wire CI/CD quality gates and cold-start UX, and guide the user through the manual GitHub/Hugging Face setup clicks followed by live end-to-end verification.

</domain>

<decisions>
## Implementation Decisions

### Locked Hosting Architecture
- **D-01 (GitHub Remote):** Push to `https://github.com/BAIZ1D/ShuttleCoach.git` (`origin`, GitHub account `BAIZ1D`, SSH/HTTPS verified via `gh auth status`).
- **D-02 (Frontend PWA Hosting):** Deploy to GitHub Pages at `https://baiz1d.github.io/ShuttleCoach/` via `.github/workflows/deploy-pages.yml` on push to `main`.
- **D-03 (Subpath Asset Compatibility):** Make Vite `base` configurable via `VITE_BASE_PATH` (default `/` locally, `/ShuttleCoach/` on GitHub Pages). Update all runtime asset fetches (`/ort/`, `/models/*.onnx`, `/models/pose_landmarker_lite.task`, PWA manifest icons, `start_url`, and Service Worker `scope`) to respect `import.meta.env.BASE_URL` so local dev (`:5173`/`:4173`) and GitHub Pages (`/ShuttleCoach/`) work identically with 100% offline PWA functionality.
- **D-04 (Cloud Backend Hosting):** Host the Tier-2 FastAPI + OpenCV backend on Hugging Face Spaces free tier (**Gradio SDK**, CPU basic / ZeroGPU — no Docker / no PRO plan required) at `BA1Z1D/shuttlecoach-api` (`https://huggingface.co/spaces/BA1Z1D/shuttlecoach-api`, live API base `https://ba1z1d-shuttlecoach-api.hf.space`). *(Note: HF username is `BA1Z1D` with `1`; GitHub username is `BAIZ1D` with `I`.)*
- **D-05 (FastAPI + Gradio Mount & Port Policy):** Space root `app.py` mounts `src.api.main:app` onto a lightweight Gradio status page via `gr.mount_gradio_app(app, demo, path="/")` serving on `0.0.0.0:7860`, with a slim Space `requirements.txt` (`fastapi`, `uvicorn[standard]`, `pydantic`, `numpy`, `opencv-python-headless`, `gradio` — no PyTorch/LightGBM at API runtime). Local development remains permanently pinned to port `6251` (`127.0.0.1:6251`, never `8000`).
- **D-06 (CORS Allowlist):** Update `src/api/main.py` `DEFAULT_ALLOWED_ORIGINS` to include `https://baiz1d.github.io` alongside localhost dev origins and `ALLOWED_ORIGINS` env override.

### Public Repo Content & README
- **D-07 (Planning Directory Policy):** Untrack and gitignore `.planning/` (`git rm -r --cached .planning` + add `.planning/` to `.gitignore`) so the public GitHub repo contains strictly source code, models, and `docs/`, while `.planning/` stays intact locally.
- **D-08 (Working Tree & Branch Hygiene):** Resolve all working-tree drift, delete the 4 stale `subagent-Phase-16-*` worktree branches, and harden `.gitignore` against `playwright-report/`, `test-results/`, `*.egg-info/`, `.planning/`, `data/raw/`, and `external/` so no >100 MB files or stray build artifacts are pushed.
- **D-09 (ML Artifacts Policy):** Keep all `models/` and `data/processed/` tracked in the public repository (all files are `<50 MB`) for full runtime availability and reproducibility.
- **D-10 (Showcase README):** Prepare root `README.md` as a full portfolio showcase featuring the live GitHub Pages demo link, Hugging Face Space API status badge, feature highlights, architecture summary, local dev setup instructions (port `6251` + Vite), and UN SDG 4 & 10 impact summary.

### HF Space Sync & Cold-Start UX
- **D-11 (Deployment & Sync Mechanism):** Add an automated GitHub Actions workflow (`.github/workflows/sync-hf-space.yml`) that pushes backend files (`app.py`, `requirements.txt`, `src/api/`, `models/onnx/onnx_manifest.json`) to `BA1Z1D/shuttlecoach-api` on push to `main` whenever `HF_TOKEN` is configured, paired with a manual push fallback script for local or first-time deployment.
- **D-12 (Gradio Root Landing Page):** Keep the Gradio page at `/` minimal: service health status, loaded model version, direct link to the live PWA (`https://baiz1d.github.io/ShuttleCoach/`), and link to FastAPI Swagger docs (`/docs`) to keep cold-start fast.
- **D-13 (Cold-Start Wake-Up UX):** Handle Hugging Face free-tier 48h sleep (~15–30s wake-up) gracefully in `tier2Client.ts` / `VideoAnalysisDock`: detect 503/timeout on health or upload, show a plain-language localized `"Waking up cloud analyzer…"` status across all 4 languages (`EN`, `ID`, `MS`, `TH`), and auto-retry within a ~45s wake-up budget before reporting unavailable.

### CI Gates & Pages Deploy Pipeline
- **D-14 (Frontend CI & Pages Pre-Deploy Gates):** `.github/workflows/deploy-pages.yml` runs the full verification suite before deploying to GitHub Pages: TypeScript check, Vitest unit tests, production build (`VITE_BASE_PATH=/ShuttleCoach/`), `<= 200 KB` gzipped main-shell bundle budget check (`check-bundle-budget.mjs`), and the Chromium multi-viewport Playwright E2E suite.
- **D-15 (Backend CI Gate):** Run Python backend `pytest` tests in GitHub Actions before syncing backend files to Hugging Face Spaces so FastAPI/OpenCV regressions are caught before deployment.
- **D-16 (API Base URL Resolution):** `.github/workflows/deploy-pages.yml` resolves `VITE_API_BASE_URL` as `${{ vars.VITE_API_BASE_URL || 'https://ba1z1d-shuttlecoach-api.hf.space' }}` so the first deploy works out-of-the-box while remaining overridable via GitHub repository variables.

### Manual Setup & Live Verification Handoff
- **D-17 (Interactive Checkpoint Mid-Execution):** Clean the repo, implement all code/workflows/HF Space files, push `main` to `https://github.com/BAIZ1D/ShuttleCoach.git`, and pause at a human-action checkpoint with an exact click-by-click walkthrough for enabling GitHub Pages (GitHub Actions source), creating the free Gradio Space `BA1Z1D/shuttlecoach-api`, and optionally adding `HF_TOKEN`.
- **D-18 (End-to-End Live Smoke Verification):** After the user confirms the manual setup clicks, run automated end-to-end live smoke checks verifying: (1) `https://baiz1d.github.io/ShuttleCoach/` returns HTTP 200, (2) PWA manifest, icons, and ONNX assets resolve under `/ShuttleCoach/`, (3) `https://ba1z1d-shuttlecoach-api.hf.space/api/v1/health` returns `status: ok`, and (4) CORS preflight from `https://baiz1d.github.io` succeeds.

### the agent's Discretion
- Exact file layout of the HF Space staging/sync helper script and workflow job caching (npm/Playwright/uv caches) to keep CI run times crisp.
- Exact wording of the localized `"Waking up cloud analyzer…"` copy in `ID`, `MS`, and `TH` (consistent with Phase 16 plain-language coaching tone).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Frontend Build, PWA & Subpath Assets
- `frontend/vite.config.ts` — Vite, `VitePWA` manifest/Workbox config, and local `/api` proxy (port `6251`)
- `frontend/src/engine/onnxWorker.ts` — Hardcoded `/ort/` and `/models/*.onnx` paths that must use `import.meta.env.BASE_URL`
- `frontend/src/perception/poseTracker.ts` — Hardcoded `/models/pose_landmarker_lite.task` path that must use `import.meta.env.BASE_URL`
- `frontend/src/api/tier2Client.ts` — Tier-2 API client already reading `import.meta.env.VITE_API_BASE_URL`; target for HF cold-start wake-up retry
- `frontend/scripts/check-bundle-budget.mjs` — `<= 200 KB` gzipped main-shell guardrail enforced in CI

### Backend API & CORS
- `src/api/main.py` — FastAPI factory, `DEFAULT_ALLOWED_ORIGINS`, `ALLOWED_ORIGINS` env override, and `DEFAULT_API_PORT = 6251`
- `src/api/routes/video.py` — Video analysis upload/status endpoints
- `src/api/routes/model.py` — ONNX manifest endpoint (`models/onnx/onnx_manifest.json`)

### Repository Hygiene & Project Docs
- `.gitignore` — Current ignore rules to harden
- `.planning/STATE.md` — Port policy (`6251` pinned) and accumulated architectural decisions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/api/tier2Client.ts`: Already supports `import.meta.env.VITE_API_BASE_URL` (line 191) and online/backend-error distinction from Phase 19.
- `frontend/scripts/check-bundle-budget.mjs`: Existing automated bundle-size check ready to plug directly into `.github/workflows/deploy-pages.yml`.
- `src/api/main.py`: Already has `get_allowed_origins()` with `ALLOWED_ORIGINS` env parsing and wildcard rejection, plus `HealthResponse` with dynamic manifest status.

### Established Patterns
- Local backend is permanently pinned to `127.0.0.1:6251` (never `8000`, which is reserved by GeoRhizome `local_bge_server.py`).
- Main shell gzipped JS bundle MUST stay `<= 200 KB` (currently ~108 KB gz); cold-start retry logic in `tier2Client.ts` and localization strings add minimal bytes.
- All user-facing strings must exist across all 4 languages (`EN`, `ID`, `MS`, `TH`) in the zero-dependency plain-language dictionary (Phase 16).

### Integration Points
- `frontend/vite.config.ts`: Add `base: process.env.VITE_BASE_PATH || '/'` and derive `manifest.start_url`, `manifest.scope`, and `manifest.icons[].src` from base.
- `frontend/src/engine/onnxWorker.ts` and `frontend/src/perception/poseTracker.ts`: Prefix `/ort/` and `/models/...` with `import.meta.env.BASE_URL`.
- `.github/workflows/`: Currently does not exist — new `deploy-pages.yml` and `sync-hf-space.yml` workflows will be created cleanly.
- `git remote`: Currently empty — `origin` will be configured to `https://github.com/BAIZ1D/ShuttleCoach.git`.

</code_context>

<specifics>
## Specific Ideas

- Exact GitHub repository URL: `https://github.com/BAIZ1D/ShuttleCoach.git`
- Exact Hugging Face Space: `BA1Z1D/shuttlecoach-api` → `https://ba1z1d-shuttlecoach-api.hf.space` (note `1` in `BA1Z1D` on HF vs `I` in `BAIZ1D` on GitHub).
- Exact GitHub Pages URL: `https://baiz1d.github.io/ShuttleCoach/`
- Note on `.planning/` untracking: Because `.planning/` will be untracked and gitignored from the public repo (D-07), planning commits for `.planning/` files will stay local/skipped once `.planning/` is ignored, while source/workflow/docs commits push cleanly to `origin`.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 20-github-repository-hygiene-pwa-github-pages-deployment-cloud-*
*Context gathered: 2026-12-11*
