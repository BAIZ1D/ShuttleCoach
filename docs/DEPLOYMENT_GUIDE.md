# ShuttleCoach SEA — Deployment Guide

This guide walks through the one-time setup for hosting **ShuttleCoach SEA** on free-tier public infrastructure:

- **Tier-1 Offline-First PWA (GitHub Pages):** `https://baiz1d.github.io/ShuttleCoach/`
- **Tier-2 FastAPI + OpenCV Video Analysis API (Hugging Face Spaces, Gradio SDK):** `https://huggingface.co/spaces/BA1Z1D/shuttlecoach-api` → `https://ba1z1d-shuttlecoach-api.hf.space`

> **Username Note:** The GitHub account is **`BAIZ1D`** (with the letter `I`), while the Hugging Face account is **`BA1Z1D`** (with the digit `1`).

---

## 1. Enable GitHub Pages (GitHub Actions Source)

1. Open [https://github.com/BAIZ1D/ShuttleCoach/settings/pages](https://github.com/BAIZ1D/ShuttleCoach/settings/pages).
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Navigate to the **Actions** tab and run (or wait for) the **Deploy PWA to GitHub Pages** workflow (`.github/workflows/deploy-pages.yml`).
4. Before publishing, the workflow enforces:
   - `npm run typecheck` (TypeScript)
   - `npm test` (Vitest unit suite)
   - `npm run build` with `VITE_BASE_PATH=/ShuttleCoach/`
   - `node scripts/check-bundle-budget.mjs --strict` (`<= 200 KB` gzipped main shell)
   - `npx playwright test` (Chromium E2E suite against the `/ShuttleCoach/` preview)
5. Once green, the live PWA is available at **`https://baiz1d.github.io/ShuttleCoach/`**.

---

## 2. Create the Hugging Face Space (`BA1Z1D/shuttlecoach-api`)

1. Sign in to [https://huggingface.co](https://huggingface.co) as **`BA1Z1D`** and click **New Space** (`https://huggingface.co/new-space`).
2. Configure the Space:
   - **Owner:** `BA1Z1D`
   - **Space name:** `shuttlecoach-api`
   - **License:** `mit` (or your preferred open license)
   - **Select the Space SDK:** **Gradio** (free CPU basic hardware — no Docker or PRO plan required)
   - **Visibility:** **Public**
3. Click **Create Space**.

> The Space runs `deploy/hf_space/app.py`, which mounts `src.api.main:app` onto a minimal Gradio status page on port `7860` (`gr.mount_gradio_app`). The slim `deploy/hf_space/requirements.txt` excludes PyTorch/LightGBM so cold starts remain fast.

---

## 3. Configure `HF_TOKEN` Secret (Automated CI Sync) & Optional `VITE_API_BASE_URL`

### Add `HF_TOKEN` Repository Secret
1. In Hugging Face, open **Settings → Access Tokens** ([https://huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)) and create a **Fine-grained** token with **Write access to contents/settings of selected repos** scoped to **`BA1Z1D/shuttlecoach-api`**.
2. In GitHub, open [https://github.com/BAIZ1D/ShuttleCoach/settings/secrets/actions](https://github.com/BAIZ1D/ShuttleCoach/settings/secrets/actions).
3. Click **New repository secret**:
   - **Name:** `HF_TOKEN`
   - **Secret:** paste your `hf_...` token.
4. Trigger **Test & Sync Tier-2 API to Hugging Face Space** (`.github/workflows/sync-hf-space.yml`) via **Actions → Run workflow** (or push a change under `src/api/` or `deploy/hf_space/`).

> When `HF_TOKEN` is unset, `sync-hf-space.yml` still runs the full backend `pytest` suite and `--stage-only` bundle verification, then exits cleanly with a skip notice.

### Optional: Override `VITE_API_BASE_URL`
By default, `.github/workflows/deploy-pages.yml` builds the PWA with:
```
VITE_API_BASE_URL = https://ba1z1d-shuttlecoach-api.hf.space
```
To point the PWA at a different Tier-2 API host without editing workflow files:
1. Open [https://github.com/BAIZ1D/ShuttleCoach/settings/variables/actions](https://github.com/BAIZ1D/ShuttleCoach/settings/variables/actions).
2. Add a repository **Variable** named `VITE_API_BASE_URL` with your custom HTTPS base URL (no trailing slash).
3. Re-run **Deploy PWA to GitHub Pages**.

---

## 4. Local Fallback Sync to Hugging Face Space

If you prefer to push the Tier-2 API bundle directly from your workstation (or for a first-time upload before configuring GitHub Secrets):

1. Dry-run stage verification (no network or token required):
   ```bash
   .venv/bin/python scripts/sync_hf_space.py --stage-only
   ```
2. Upload to `BA1Z1D/shuttlecoach-api`:
   ```bash
   HF_TOKEN=hf_your_write_token .venv/bin/python scripts/sync_hf_space.py
   ```

---

## 5. Verify the Live Deployment End-to-End

After both GitHub Pages and the Hugging Face Space finish building, run the live smoke verification script from the repository root:

```bash
bash scripts/verify_live_deployment.sh
```

This checks:
1. `https://baiz1d.github.io/ShuttleCoach/` returns HTTP 200.
2. Subpath PWA manifest, icons, and ONNX assets resolve under `/ShuttleCoach/`.
3. `https://ba1z1d-shuttlecoach-api.hf.space/api/v1/health` returns `status: "ok"` (accounting for free-tier cold-start wake-up).
4. CORS preflight from `Origin: https://baiz1d.github.io` succeeds.

---

## Local Development Reminder

- **Tier-1 Frontend (Vite):** `cd frontend && npm run dev` (`http://127.0.0.1:5173/`)
- **Tier-2 Backend (FastAPI):** permanently pinned to **`127.0.0.1:6251`** (never port `8000`):
  ```bash
  uv run uvicorn src.api.main:app --host 127.0.0.1 --port 6251 --reload
  ```
