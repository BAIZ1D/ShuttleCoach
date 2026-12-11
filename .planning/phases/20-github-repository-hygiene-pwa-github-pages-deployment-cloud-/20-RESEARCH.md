# Phase 20: GitHub Repository Hygiene, PWA GitHub Pages Deployment & Cloud Backend Hosting - Research

**Researched:** 2026-12-11
**Domain:** GitHub Repository Hygiene, Vite + `vite-plugin-pwa` Subpath Deployment (GitHub Pages), Hugging Face Spaces Free Gradio SDK + FastAPI Hosting, CI/CD Quality Gates, and Cold-Start Wake-Up UX
**Confidence:** HIGH

## Summary

Phase 20 publishes ShuttleCoach SEA to a clean public GitHub repository (`https://github.com/BAIZ1D/ShuttleCoach.git`), deploys the 100% offline-first PWA to GitHub Pages (`https://baiz1d.github.io/ShuttleCoach/`), hosts the Tier-2 FastAPI + OpenCV video analysis backend on Hugging Face Spaces free tier (`BA1Z1D/shuttlecoach-api` → `https://ba1z1d-shuttlecoach-api.hf.space`), wires automated CI/CD gates and cold-start wake-up UX, and concludes with a guided manual setup checkpoint plus automated live end-to-end smoke verification.

Codebase inspection revealed **five critical technical details** that planning must address directly to avoid silent build/CI/runtime failures:
1. **`frontend/scripts/check-bundle-budget.mjs` breaks under subpath builds**: `resolveDistAsset(href)` currently strips only leading `/` (`href.replace(/^\/+/, '')`). When `VITE_BASE_PATH=/ShuttleCoach/` is set, `dist/index.html` references `/ShuttleCoach/assets/index-*.js`, causing `ENOENT` unless `check-bundle-budget.mjs` strips the configured `VITE_BASE_PATH` prefix before resolving inside `frontend/dist/`.
2. **Playwright E2E subpath navigation trap**: `frontend/playwright.config.ts` hardcodes `baseURL: 'http://127.0.0.1:4173'` and `frontend/e2e/helpers/navigation.ts` calls `page.goto('/')`. When `vite build` + `vite preview` run with `VITE_BASE_PATH=/ShuttleCoach/`, `vite preview` serves the app at `http://127.0.0.1:4173/ShuttleCoach/` and Playwright's `page.goto('/')` ignores `baseURL`'s path segment! `playwright.config.ts` must derive `baseURL` & `webServer.url` from `VITE_BASE_PATH` and `navigation.ts` must call `page.goto('./')`.
3. **Actual ONNX manifest filename is `models/onnx/manifest.json`** (not `onnx_manifest.json`): `src/api/routes/model.py:13` reads `models/onnx/manifest.json`. The HF Space sync workflow and helper script must bundle `src/__init__.py`, `src/api/**`, and `models/onnx/manifest.json`. Furthermore, `src/api/` has **zero** imports of PyTorch, LightGBM, pandas, or scikit-learn, so both HF Space and backend CI run with slim dependencies (`fastapi`, `uvicorn[standard]`, `pydantic`, `numpy`, `opencv-python-headless`, `gradio`).
4. **GitHub CLI OAuth token lacks `workflow` scope**: `gh auth status` shows `BAIZ1D` is authenticated with `ssh` protocol and token scopes `admin:public_key, gist, read:org, repo` (no `workflow` scope). Pushing `.github/workflows/*.yml` over **SSH** (`git@github.com:BAIZ1D/ShuttleCoach.git`) works without OAuth scope restrictions, whereas HTTPS with the current token would reject workflow file pushes.
5. **Stale worktrees lock the 4 `subagent-Phase-16-*` branches**: `git worktree list` shows 4 active worktrees under `~/.gemini/antigravity/worktrees/...`. `git worktree remove --force <path>` (or `git worktree prune`) must run **before** `git branch -D` will succeed. Also, root `README.md` currently links to `.planning/...` files, which must be removed when `.planning/` is untracked/gitignored (D-07/D-10).

**Primary recommendation:** Structure execution into clean waves: (1) Repo hygiene, `.gitignore` hardening, worktree cleanup, and Vite/PWA/Playwright/budget subpath compatibility + cold-start wake-up UX; (2) Backend CORS update, HF Space Gradio+FastAPI wrapper (`deploy/hf_space/`), sync helper, CI workflows (`deploy-pages.yml` + `sync-hf-space.yml`), and portfolio `README.md`; (3) Local full-gate verification, git push to `BAIZ1D/ShuttleCoach`, interactive manual setup checkpoint (GitHub Pages + HF Space creation), and automated live smoke checks.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01 (GitHub Remote):** Push to `https://github.com/BAIZ1D/ShuttleCoach.git` (`origin`, GitHub account `BAIZ1D`, SSH/HTTPS verified via `gh auth status`).
- **D-02 (Frontend PWA Hosting):** Deploy to GitHub Pages at `https://baiz1d.github.io/ShuttleCoach/` via `.github/workflows/deploy-pages.yml` on push to `main`.
- **D-03 (Subpath Asset Compatibility):** Make Vite `base` configurable via `VITE_BASE_PATH` (default `/` locally, `/ShuttleCoach/` on GitHub Pages). Update all runtime asset fetches (`/ort/`, `/models/*.onnx`, `/models/pose_landmarker_lite.task`, PWA manifest icons, `start_url`, and Service Worker `scope`) to respect `import.meta.env.BASE_URL` so local dev (`:5173`/`:4173`) and GitHub Pages (`/ShuttleCoach/`) work identically with 100% offline PWA functionality.
- **D-04 (Cloud Backend Hosting):** Host the Tier-2 FastAPI + OpenCV backend on Hugging Face Spaces free tier (**Gradio SDK**, CPU basic / ZeroGPU — no Docker / no PRO plan required) at `BA1Z1D/shuttlecoach-api` (`https://huggingface.co/spaces/BA1Z1D/shuttlecoach-api`, live API base `https://ba1z1d-shuttlecoach-api.hf.space`). *(Note: HF username is `BA1Z1D` with `1`; GitHub username is `BAIZ1D` with `I`.)*
- **D-05 (FastAPI + Gradio Mount & Port Policy):** Space root `app.py` mounts `src.api.main:app` onto a lightweight Gradio status page via `gr.mount_gradio_app(app, demo, path="/")` serving on `0.0.0.0:7860`, with a slim Space `requirements.txt` (`fastapi`, `uvicorn[standard]`, `pydantic`, `numpy`, `opencv-python-headless`, `gradio` — no PyTorch/LightGBM at API runtime). Local development remains permanently pinned to port `6251` (`127.0.0.1:6251`, never `8000`).
- **D-06 (CORS Allowlist):** Update `src/api/main.py` `DEFAULT_ALLOWED_ORIGINS` to include `https://baiz1d.github.io` alongside localhost dev origins and `ALLOWED_ORIGINS` env override.
- **D-07 (Planning Directory Policy):** Untrack and gitignore `.planning/` (`git rm -r --cached .planning` + add `.planning/` to `.gitignore`) so the public GitHub repo contains strictly source code, models, and `docs/`, while `.planning/` stays intact locally.
- **D-08 (Working Tree & Branch Hygiene):** Resolve all working-tree drift, delete the 4 stale `subagent-Phase-16-*` worktree branches, and harden `.gitignore` against `playwright-report/`, `test-results/`, `*.egg-info/`, `.planning/`, `data/raw/`, and `external/` so no >100 MB files or stray build artifacts are pushed.
- **D-09 (ML Artifacts Policy):** Keep all `models/` and `data/processed/` tracked in the public repository (all files are `<50 MB`) for full runtime availability and reproducibility.
- **D-10 (Showcase README):** Prepare root `README.md` as a full portfolio showcase featuring the live GitHub Pages demo link, Hugging Face Space API status badge, feature highlights, architecture summary, local dev setup instructions (port `6251` + Vite), and UN SDG 4 & 10 impact summary.
- **D-11 (Deployment & Sync Mechanism):** Add an automated GitHub Actions workflow (`.github/workflows/sync-hf-space.yml`) that pushes backend files (`app.py`, `requirements.txt`, `src/api/`, `models/onnx/manifest.json`) to `BA1Z1D/shuttlecoach-api` on push to `main` whenever `HF_TOKEN` is configured, paired with a manual push fallback script for local or first-time deployment.
- **D-12 (Gradio Root Landing Page):** Keep the Gradio page at `/` minimal: service health status, loaded model version, direct link to the live PWA (`https://baiz1d.github.io/ShuttleCoach/`), and link to FastAPI Swagger docs (`/docs`) to keep cold-start fast.
- **D-13 (Cold-Start Wake-Up UX):** Handle Hugging Face free-tier 48h sleep (~15–30s wake-up) gracefully in `tier2Client.ts` / `VideoAnalysisDock`: detect 503/timeout on health or upload, show a plain-language localized `"Waking up cloud analyzer…"` status across all 4 languages (`EN`, `ID`, `MS`, `TH`), and auto-retry within a ~45s wake-up budget before reporting unavailable.
- **D-14 (Frontend CI & Pages Pre-Deploy Gates):** `.github/workflows/deploy-pages.yml` runs the full verification suite before deploying to GitHub Pages: TypeScript check, Vitest unit tests, production build (`VITE_BASE_PATH=/ShuttleCoach/`), `<= 200 KB` gzipped main-shell bundle budget check (`check-bundle-budget.mjs`), and the Chromium multi-viewport Playwright E2E suite.
- **D-15 (Backend CI Gate):** Run Python backend `pytest` tests in GitHub Actions before syncing backend files to Hugging Face Spaces so FastAPI/OpenCV regressions are caught before deployment.
- **D-16 (API Base URL Resolution):** `.github/workflows/deploy-pages.yml` resolves `VITE_API_BASE_URL` as `${{ vars.VITE_API_BASE_URL || 'https://ba1z1d-shuttlecoach-api.hf.space' }}` so the first deploy works out-of-the-box while remaining overridable via GitHub repository variables.
- **D-17 (Interactive Checkpoint Mid-Execution):** Clean the repo, implement all code/workflows/HF Space files, push `main` to `https://github.com/BAIZ1D/ShuttleCoach.git`, and pause at a human-action checkpoint with an exact click-by-click walkthrough for enabling GitHub Pages (GitHub Actions source), creating the free Gradio Space `BA1Z1D/shuttlecoach-api`, and optionally adding `HF_TOKEN`.
- **D-18 (End-to-End Live Smoke Verification):** After the user confirms the manual setup clicks, run automated end-to-end live smoke checks verifying: (1) `https://baiz1d.github.io/ShuttleCoach/` returns HTTP 200, (2) PWA manifest, icons, and ONNX assets resolve under `/ShuttleCoach/`, (3) `https://ba1z1d-shuttlecoach-api.hf.space/api/v1/health` returns `status: ok`, and (4) CORS preflight from `https://baiz1d.github.io` succeeds.

### the agent's Discretion
- Exact file layout of the HF Space staging/sync helper script and workflow job caching (npm/Playwright/uv caches) to keep CI run times crisp.
- Exact wording of the localized `"Waking up cloud analyzer…"` copy in `ID`, `MS`, and `TH` (consistent with Phase 16 plain-language coaching tone).

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Offline PWA & ONNX Web inference | Static CDN (GitHub Pages `/ShuttleCoach/`) | Browser Service Worker (Workbox) | Zero server cost, 100% offline capability after first visit, `< 50 ms` local inference. |
| Tier-2 Video Clip Analysis & Model Manifest | Cloud API (HF Spaces `BA1Z1D/shuttlecoach-api`, Gradio SDK + FastAPI on `:7860`) | Browser `tier2Client.ts` (45s cold-start retry + offline sample fallback) | Free CPU Basic hosting with OpenCV headless; graceful wake-up hides 15–30s 48h sleep. |
| Frontend Pre-Deploy Quality Gate | GitHub Actions (`deploy-pages.yml`) | Local `npm run build` + `check-bundle-budget.mjs` | Blocks broken TS, failing Vitest/Playwright, or `> 200 KB` gzipped bundles from reaching Pages. |
| Backend CI & Space Sync | GitHub Actions (`sync-hf-space.yml`) | Local fallback script (`scripts/sync_hf_space.py`) | Runs `pytest tests/test_api.py tests/test_cv_worker.py` before pushing slim backend bundle to HF Space. |

---

## Standard Stack

### Core Tools & Actions
| Tool / Action | Version / Pin | Purpose | Why Standard |
|---|---|---|---|
| `actions/checkout` | `@v4` | Repo checkout in GitHub Actions | Official GitHub action, Node 20 runtime. |
| `actions/setup-node` | `@v4` | Node 22/24 setup with npm cache (`cache-dependency-path: frontend/package-lock.json`) | Fast deterministic `npm ci` in CI. |
| `actions/configure-pages` | `@v5` | Configures GitHub Pages environment | Official GitHub Pages deployment action. |
| `actions/upload-pages-artifact` | `@v3` | Archives `frontend/dist` for Pages | Official Pages artifact uploader. |
| `actions/deploy-pages` | `@v4` | Deploys artifact to `github-pages` environment | Official Pages deployer (requires `pages: write`, `id-token: write`). |
| `actions/setup-python` | `@v5` | Python 3.12 setup in backend CI | Matches `pyproject.toml` (`requires-python = ">=3.12"`). |
| `gradio` | `>=5.25.0,<6` (e.g., `5.29.1`) | Lightweight status landing UI + `gr.mount_gradio_app` | Required by HF Spaces free Gradio SDK (`sdk: gradio`); mounts FastAPI seamlessly on `:7860`. |
| `huggingface_hub` | `>=0.29.0` | Programmatic Space folder upload in CI & fallback script | Official HF Python SDK; `HfApi().upload_folder()` avoids git-lfs pitfalls and supports clean syncs with `HF_TOKEN`. |
| `vite-plugin-pwa` | `^2.0.0` (installed) | Service Worker + Web App Manifest | Already installed in `frontend/package.json`; supports `base`-derived `start_url`, `scope`, and `workbox.navigateFallback`. |

### Slim Hugging Face Space `requirements.txt` (D-05)
Verified zero imports of `torch`, `lightgbm`, `sklearn`, `onnx`, or `pandas` in `src/api/**`:
```txt
fastapi>=0.115.0,<1.0.0
uvicorn[standard]>=0.32.0,<1.0.0
pydantic>=2.10.0,<3.0.0
numpy>=1.26.0,<3.0.0
opencv-python-headless>=4.10.0
gradio>=5.25.0,<6.0.0
```
*(In backend CI, install `-r deploy/hf_space/requirements.txt pytest httpx` to run `pytest tests/test_api.py tests/test_cv_worker.py` in ~15 seconds without downloading PyTorch.)*

---

## Architecture Patterns

### Pattern 1: Configurable Vite Subpath (`VITE_BASE_PATH`) + `vite-plugin-pwa`
In `frontend/vite.config.ts`, normalize `VITE_BASE_PATH` so it always starts and ends with `/`:
```ts
function normalizeBasePath(raw?: string): string {
  const trimmed = (raw ?? '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);
```
Then apply `basePath` consistently across:
- `base: basePath`
- `VitePWA({ ... })`:
  - `manifest.start_url: basePath`
  - `manifest.scope: basePath`
  - `manifest.icons[].src`: `${basePath}icons/icon-192.svg`, `${basePath}icons/icon-512.svg`
  - `workbox.navigateFallback: `${basePath}index.html``
  - `workbox.navigateFallbackDenylist: [/^\/api\//, /\/api\//]`
- `frontend/index.html`: `<link rel="icon" href="/icons/icon-192.svg" />` — Vite automatically rewrites root-relative `/icons/...` in `index.html` with `base` during `vite build`, or `%BASE_URL%icons/icon-192.svg` makes it explicit.

### Pattern 2: `import.meta.env.BASE_URL` in Module Web Worker (`onnxWorker.ts`) & `poseTracker.ts`
`frontend/src/engine/onnxPredictor.ts:56` already instantiates `onnxWorker.ts` as an ES module worker:
```ts
new Worker(new URL('./onnxWorker.ts', import.meta.url), { type: 'module' })
```
Vite statically replaces `import.meta.env.BASE_URL` inside ES module workers at build time.
- In `frontend/src/engine/onnxWorker.ts`:
  ```ts
  const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  ort.env.wasm.wasmPaths = `${BASE_URL}ort/`;
  // ...
  ort.InferenceSession.create(`${BASE_URL}models/stroke_classifier.onnx`, options),
  ort.InferenceSession.create(`${BASE_URL}models/landing_mlp.onnx`, options),
  ort.InferenceSession.create(`${BASE_URL}models/win_predictor.onnx`, options),
  ort.InferenceSession.create(`${BASE_URL}models/kinematic_classifier.onnx`, options),
  ```
- In `frontend/src/perception/poseTracker.ts`:
  ```ts
  const BASE_URL = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/');
  export const DEFAULT_WASM_BASE_PATH = `${BASE_URL}mediapipe/wasm`;
  export const DEFAULT_POSE_MODEL_PATH = `${BASE_URL}models/pose_landmarker_lite.task`;
  ```
  Locally and in Vitest (`base: '/'`), these evaluate to `'/mediapipe/wasm'` and `'/models/pose_landmarker_lite.task'`, preserving 100% compatibility with existing `poseTracker.test.ts`.

### Pattern 3: Subpath-Aware `check-bundle-budget.mjs` & Playwright Config
1. **`frontend/scripts/check-bundle-budget.mjs`**:
   Strip `VITE_BASE_PATH` from `href` before resolving inside `distDir`:
   ```js
   const rawBase = (process.env.VITE_BASE_PATH || '/').trim();
   const normalizedBase =
     rawBase === '/' || !rawBase
       ? '/'
       : `/${rawBase.replace(/^\/+|\/+$/g, '')}/`;

   function resolveDistAsset(href) {
     let cleanHref = href.split(/[?#]/)[0];
     if (normalizedBase !== '/' && cleanHref.startsWith(normalizedBase)) {
       cleanHref = cleanHref.slice(normalizedBase.length);
     }
     cleanHref = cleanHref.replace(/^\/+/, '');
     const resolved = path.resolve(distDir, cleanHref);
     if (!resolved.startsWith(distDir + path.sep)) {
       throw new Error(`Refusing to read asset outside frontend/dist/: ${href} -> ${resolved}`);
     }
     return resolved;
   }
   ```
   Also run `node scripts/check-bundle-budget.mjs --strict` in CI so budget/isolation violations fail the pipeline!
2. **`frontend/playwright.config.ts` & `frontend/e2e/helpers/navigation.ts`**:
   ```ts
   const rawBase = (process.env.VITE_BASE_PATH ?? '/').trim();
   const basePath =
     !rawBase || rawBase === '/'
       ? '/'
       : `/${rawBase.replace(/^\/+|\/+$/g, '')}/`;
   const previewBaseUrl = `http://127.0.0.1:4173${basePath}`;
   ```
   Set `use.baseURL = previewBaseUrl` and `webServer.url = previewBaseUrl`.
   In `frontend/e2e/helpers/navigation.ts:22`, change `await page.goto('/')` → `await page.goto('./')` so Playwright navigates to `http://127.0.0.1:4173/ShuttleCoach/` when `VITE_BASE_PATH=/ShuttleCoach/` and `http://127.0.0.1:4173/` locally.

### Pattern 4: Hugging Face Spaces Gradio SDK + FastAPI Mount (`deploy/hf_space/`)
Keep HF Space deployment files cleanly separated from root `README.md` under `deploy/hf_space/`:
- `deploy/hf_space/README.md` — YAML frontmatter required by HF Spaces:
  ```yaml
  ---
  title: ShuttleCoach SEA API
  emoji: 🏸
  colorFrom: green
  colorTo: teal
  sdk: gradio
  sdk_version: 5.29.1
  app_file: app.py
  pinned: false
  ---
  ```
- `deploy/hf_space/app.py` — Imports `app` from `src.api.main`, builds a lightweight `gr.Blocks` status page (showing live health status, loaded `model_version`, link to `https://baiz1d.github.io/ShuttleCoach/`, and link to `/docs`), mounts via `app = gr.mount_gradio_app(app, demo, path="/")`, and launches `uvicorn.run(app, host="0.0.0.0", port=7860)` in `if __name__ == "__main__":`.
- `deploy/hf_space/requirements.txt` — Slim runtime dependencies (no PyTorch/LightGBM).
- `scripts/sync_hf_space.py` — Stages a clean temp directory containing:
  - `deploy/hf_space/README.md` → `README.md`
  - `deploy/hf_space/app.py` → `app.py`
  - `deploy/hf_space/requirements.txt` → `requirements.txt`
  - `src/__init__.py` → `src/__init__.py`
  - `src/api/**` (excluding `__pycache__`) → `src/api/**`
  - `models/onnx/manifest.json` → `models/onnx/manifest.json`
  And uploads via `HfApi(token=os.environ["HF_TOKEN"]).upload_folder(folder_path=staging, repo_id="BA1Z1D/shuttlecoach-api", repo_type="space", delete_patterns=["**"])` (with `--dry-run` / `--stage-only` support for local verification and fallback manual push).

### Pattern 5: Cold-Start Wake-Up UX (`tier2Client.ts`, `useVideoAnalysis.ts`, `translations.ts`)
- **Detection**: HF Spaces free tier returns HTTP `502`/`503`/`504` or hangs past request timeout (~5–8s) while waking up from 48h sleep (~15–30s).
- **Retry helper in `tier2Client.ts`**:
  Add `RetryOptions` (`onWakingUp?: () => void`, `wakeBudgetMs?: number` default `45_000`, `retryDelayMs?: number` default `3_000`, `signal?: AbortSignal`) to `requestVideoUploadSession()` (and optionally a `wakeCloudBackend()` / retryable `checkLatestModel()`).
  - Never retry when `isDeviceOffline()` is true or on `4xx` validation errors (`400`, `413`, `415`, `422`).
  - On `502`/`503`/`504` or timeout/network error while online: call `onWakingUp?.()`, wait `retryDelayMs` (abortable via `signal`), and retry until `Date.now() - startedAt >= wakeBudgetMs`.
  - If budget is exhausted, set `lastVideoFailureReason = 'server_unreachable'` and return `null`.
- **UI integration in `useVideoAnalysis.ts` & `VideoAnalysisDock.tsx`**:
  - Pass `onWakingUp: () => setStatusMessage(t('video.wakingUp', language))` and an `AbortController` signal (aborted on `cancelAndReset` / unmount) into `requestVideoUploadSession`.
  - Because `phase` is already `'uploading'` (`isBusy === true`), both the expanded `VideoAnalysisDock` progress bar and the minimized stepper bar automatically render the spinner + `statusMessage` (`"Waking up cloud analyzer…"`) with zero layout churn and minimal bundle delta (~0.4 KB gz).
- **Localized copy (`frontend/src/i18n/translations.ts`)** — plain-language, zero banned jargon:
  - `EN`: `'video.wakingUp': 'Waking up cloud analyzer…'`
  - `ID`: `'video.wakingUp': 'Menyiapkan penganalisis video…'`
  - `MS`: `'video.wakingUp': 'Menyediakan penganalisis video…'`
  - `TH`: `'video.wakingUp': 'กำลังเปิดระบบวิเคราะห์วิดีโอ…'`

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| GitHub Pages deployment | Custom `gh-pages` branch force-push scripts | `actions/configure-pages@v5` + `upload-pages-artifact@v3` + `deploy-pages@v4` | Official OIDC-authenticated pipeline; no orphan branch clutter in git history. |
| HF Space file sync | Hand-rolled `curl` multipart uploads to HF Hub | `huggingface_hub.HfApi().upload_folder()` | Handles commit creation, atomic multi-file sync, and `delete_patterns` cleanly with `HF_TOKEN`. |
| Subpath asset rewriting | Custom PostCSS/Rollup string-replace plugins | Vite `base` + `import.meta.env.BASE_URL` + `VitePWA` manifest/Workbox fields | Native Vite/Workbox support, statically inlined in both main bundle and module workers. |

---

## Common Pitfalls

### Pitfall 1: `git branch -D` Fails on Worktree-Checked-Out Branches
- **What goes wrong:** Running `git branch -D subagent-Phase-16-01-Executor-self-2d70fc8e` fails with `error: Cannot delete branch ... checked out at '...'`.
- **How to avoid:** Run `git worktree remove --force <worktree_path>` for all 4 Phase 16 worktrees (and `git worktree prune`) **before** deleting the 4 branches.

### Pitfall 2: Pushing `.github/workflows/*.yml` Over HTTPS Without `workflow` Scope
- **What goes wrong:** `gh auth status` shows scopes `admin:public_key, gist, read:org, repo` (missing `workflow`). Pushing workflow files over HTTPS fails with `refusing to allow an OAuth App to create or update workflow`.
- **How to avoid:** Configure `origin` with SSH (`git@github.com:BAIZ1D/ShuttleCoach.git`) — `gh auth status` confirms SSH is already the active git protocol — or run `gh auth refresh -s workflow` if HTTPS is used.

### Pitfall 3: Broken `.planning/` Links in Public `README.md`
- **What goes wrong:** Current `README.md` links to `.planning/specs/SRS.md`, `.planning/specs/DIAGRAMS.md`, `.planning/reports/UN_SDG_IMPACT_REPORT.md`, and `.planning/phases/13-.../13-UAT.md`. After D-07 untracks `.planning/`, all those links 404 on GitHub.
- **How to avoid:** Rewrite root `README.md` (D-10) with zero `.planning/` links — reference only tracked paths (`models/eval_report.json`, `models/onnx/manifest.json`, `data/processed/manifest.json`, `src/api/main.py`, `frontend/`) and live URLs.

### Pitfall 4: `git rm -r --cached .planning` vs Ongoing Local GSD State
- **What goes wrong:** Accidentally running `git rm -r .planning` (without `--cached`) deletes `.planning/` from disk!
- **How to avoid:** Always use `git rm -r --cached .planning` so local `.planning/` files remain 100% intact while untracked from git, then add `.planning/` to `.gitignore`.

### Pitfall 5: Uncommitted Drift in `src/models/landing.py`, `models/landing_mlp.pt`, `models/eval_report.json`
- **What goes wrong:** Pushing without resolving the 3 modified files leaves dirty working tree drift.
- **How to avoid:** Inspect the diff (already confirmed: `eval_report.json` shows improved `mean_euclidean_error_m: 1.539331` matching `README.md`), run `.venv/bin/pytest tests/test_models.py tests/test_onnx_export.py` to verify green, and commit cleanly before pushing.

### Pitfall 6: `sync-hf-space.yml` Failing When `HF_TOKEN` Is Not Yet Configured
- **What goes wrong:** On the first push to `main` (before the user creates the Space and adds `HF_TOKEN` secret), `sync-hf-space.yml` would show a red X on GitHub if the sync step fails on empty `HF_TOKEN`.
- **How to avoid:** Always run the `pytest` backend gate job; make the HF Space upload step conditional on `if: ${{ secrets.HF_TOKEN != '' }}` (or check `[ -n "$HF_TOKEN" ]` and print a helpful skip notice) so CI stays green before and after `HF_TOKEN` is added.

### Pitfall 7: `Workbox` `navigateFallback` and `runtimeCaching` Under `/ShuttleCoach/`
- **What goes wrong:** Leaving `navigateFallback` unset or defaulting to `/index.html` causes offline reloads on `/ShuttleCoach/` to fail; leaving `runtimeCaching` matching only `/^\/api\/.*$/i` is fine for same-origin, and cross-origin calls to `https://ba1z1d-shuttlecoach-api.hf.space/api/...` naturally bypass precache.
- **How to avoid:** Explicitly set `workbox.navigateFallback: `${basePath}index.html`` and `navigateFallbackDenylist: [/^\/api\//, /\/api\//]`.

---

## Code Examples

### Example 1: `deploy/hf_space/app.py` (FastAPI + Gradio SDK on `:7860`)
```python
"""Hugging Face Spaces entrypoint mounting ShuttleCoach SEA Tier-2 FastAPI + Gradio status UI."""

from __future__ import annotations

import os
import gradio as gr
import uvicorn

from src.api.main import app as fastapi_app
from src.api.routes.model import load_onnx_manifest

PWA_URL = "https://baiz1d.github.io/ShuttleCoach/"


def _build_status_markdown() -> str:
    try:
        manifest = load_onnx_manifest()
        status_line = f"**Status:** Online (`model_version`: `{manifest.model_version}`)"
    except Exception:
        status_line = "**Status:** Degraded (`manifest.json` unavailable)"

    return (
        "# ShuttleCoach SEA — Tier-2 Video Analysis API\n\n"
        f"{status_line}\n\n"
        f"- **Live Offline-First PWA:** [{PWA_URL}]({PWA_URL})\n"
        "- **FastAPI Swagger Docs:** [/docs](/docs)\n"
        "- **Health Endpoint:** [/api/v1/health](/api/v1/health)\n"
    )


with gr.Blocks(title="ShuttleCoach SEA API") as demo:
    gr.Markdown(_build_status_markdown())

app = gr.mount_gradio_app(fastapi_app, demo, path="/")

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", "7860")),
    )
```

### Example 2: `src/api/main.py` CORS Allowlist Update (D-06)
```python
DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:4173",
    "https://baiz1d.github.io",
]
```

### Example 3: `.github/workflows/deploy-pages.yml` Core Structure (D-02, D-14, D-16)
```yaml
name: Deploy PWA to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build-and-verify:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    env:
      VITE_BASE_PATH: /ShuttleCoach/
      VITE_API_BASE_URL: ${{ vars.VITE_API_BASE_URL || 'https://ba1z1d-shuttlecoach-api.hf.space' }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - run: node scripts/check-bundle-budget.mjs --strict
      - name: Install Playwright Chromium
        run: npx playwright install --with-deps chromium
      - name: Run Playwright E2E Suite
        run: npx playwright test
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: frontend/dist

  deploy:
    needs: build-and-verify
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

---

## Environment Availability

| Dependency | Required By | Available | Version / Path | Fallback |
|---|---|---|---|---|
| `git` | Repo hygiene & push | Yes | `/opt/homebrew/bin/git` | — |
| `gh` | GitHub auth & Pages/repo checks | Yes | `2.89.0` (logged in as `BAIZ1D`, SSH) | — |
| `node` / `npm` | Frontend build, Vitest, Playwright | Yes | `/opt/homebrew/bin/node` (v24 via fnm) | — |
| `uv` / `.venv` | Python backend pytest & sync script | Yes | `/opt/homebrew/bin/uv` + `.venv/` | — |
| `curl` (`/usr/bin/curl`) | Live smoke checks (D-18) | Yes | `/usr/bin/curl` | — |
| `HF_TOKEN` | Automated HF Space push | Pending manual checkpoint (D-17) | User configures at checkpoint | Local manual push fallback script |

**Repo artifact audit (verified):**
- `models/`: `10M` total (largest file `stroke_classifier.onnx` = `2.77 MB` — well under GitHub's 50 MB warning / 100 MB limit).
- `data/processed/`: `6.0M` total.
- `frontend/public/models/` & `frontend/public/ort/`: already gitignored in `frontend/.gitignore` and generated deterministically by `npm run prebuild` (`sync-assets.mjs`).
- `external/` (contains 36M pack file) & `data/raw/`: already in root `.gitignore`.
- Missing from root `.gitignore` (to add per D-08): `.planning/`, `playwright-report/`, `test-results/`, `*.egg-info/`.

---

## Validation Architecture

### Test Framework
| Layer | Framework | Config File | Quick Run Command |
|---|---|---|---|
| Frontend Unit | Vitest `^3.2.4` (jsdom) | `frontend/vite.config.ts` | `cd frontend && npm test` |
| Frontend Typecheck | TypeScript `^5.7.3` | `frontend/tsconfig.json` | `cd frontend && npm run typecheck` |
| Frontend Bundle Budget | Custom Node script | `frontend/scripts/check-bundle-budget.mjs` | `cd frontend && node scripts/check-bundle-budget.mjs --strict` |
| Frontend E2E | Playwright `^1.65.2` (Chromium) | `frontend/playwright.config.ts` | `cd frontend && VITE_BASE_PATH=/ShuttleCoach/ npx playwright test` |
| Backend API & CV | pytest `>=8.2.0` | `pyproject.toml` | `.venv/bin/pytest tests/test_api.py tests/test_cv_worker.py -q` |
| Live Smoke (D-18) | `/usr/bin/curl` assertions | Inline / smoke script | HTTP 200 Pages + manifest + ONNX + HF `/api/v1/health` + CORS preflight |

### Phase Requirements → Test Map
| Decision / Req | Behavior | Test Type | Automated Command |
|---|---|---|---|
| D-03 (Subpath) | Build with `VITE_BASE_PATH=/ShuttleCoach/` emits prefixed manifest, SW, worker asset URLs, and passes strict bundle budget | Build + Unit + E2E | `cd frontend && VITE_BASE_PATH=/ShuttleCoach/ npm run build && VITE_BASE_PATH=/ShuttleCoach/ node scripts/check-bundle-budget.mjs --strict && VITE_BASE_PATH=/ShuttleCoach/ npx playwright test` |
| D-06 (CORS) | `https://baiz1d.github.io` allowed on CORS preflight (`GET`/`POST`/`PUT`/`OPTIONS`) while untrusted origins remain blocked | Unit (FastAPI TestClient) | `.venv/bin/pytest tests/test_api.py -k cors -q` |
| D-05 / D-12 (HF Space) | `deploy/hf_space/app.py` mounts FastAPI + Gradio cleanly and `scripts/sync_hf_space.py --stage-only` bundles exact required files (`models/onnx/manifest.json`, `src/api/**`, `src/__init__.py`) | Unit / Dry-run | `.venv/bin/python scripts/sync_hf_space.py --stage-only` |
| D-13 (Cold-Start UX) | `tier2Client.ts` retries 503/timeout within wake budget, invokes `onWakingUp`, aborts cleanly on cancel, and renders localized `video.wakingUp` across `EN`/`ID`/`MS`/`TH` without banned jargon | Unit (Vitest) + E2E | `cd frontend && npx vitest run src/api/tier2Client.test.ts src/hooks/useVideoAnalysis.test.ts src/i18n/translations.test.ts` |
| D-07 / D-08 (Hygiene) | `.planning/`, `playwright-report/`, `test-results/`, `*.egg-info/` untracked & ignored; zero stale Phase-16 worktrees/branches; zero >50 MB tracked files | Git verification | `git status --short && git branch -a && git worktree list && git ls-files .planning` |
| D-18 (Live Smoke) | Live Pages HTTP 200, manifest/icons/ONNX under `/ShuttleCoach/`, HF Space `/api/v1/health` returns `status: ok`, CORS preflight succeeds | Live HTTP smoke | `/usr/bin/curl` verification script against live URLs |

### Sampling Rate
- **Per task commit:** Targeted unit test (`vitest run <file>` or `pytest tests/test_api.py -q`).
- **Per wave merge:** Full frontend (`typecheck` + `test` + `VITE_BASE_PATH=/ShuttleCoach/ build` + `check-bundle-budget.mjs --strict` + `playwright test`) and backend (`pytest tests/test_api.py tests/test_cv_worker.py`).
- **Phase gate:** All CI workflows green + live smoke checks (D-18) passing.

---

## Security Domain

### Applicable ASVS L1 Controls
| ASVS Category | Applies | Standard Control |
|---|---|---|
| V1 / V14 CORS & Origins | Yes | Explicit `DEFAULT_ALLOWED_ORIGINS` (`https://baiz1d.github.io` + localhost dev); `get_allowed_origins()` explicitly rejects `*` wildcard; `allow_credentials=False`. |
| V14 Secrets & CI Supply Chain | Yes | `HF_TOKEN` stored strictly in GitHub Actions Secrets (`secrets.HF_TOKEN`), never committed to repo, logs, or frontend `VITE_*` env vars. Minimal `GITHUB_TOKEN` permissions (`contents: read`, `pages: write`, `id-token: write`). |
| V12 File Handling / Path Safety | Yes | `check-bundle-budget.mjs` enforces `resolved.startsWith(distDir + path.sep)` even after base-path stripping; `src/api/routes/video.py` already enforces UUID validation, 50 MB cap, and `is_relative_to(staging_root)`. |
| V10 Privacy / No PII Leakage | Yes | `.planning/` untracked/gitignored from public repo; telemetry endpoint continues rejecting extra/PII fields with 422. |

### Known Threat Patterns
| Pattern | Risk | Mitigation |
|---|---|---|
| Leaking `HF_TOKEN` in client bundle or git | Unauthorized Space overwrite | Never prefix with `VITE_`; store only in GitHub repo secrets or local env var. |
| Wildcard CORS (`*`) | Cross-origin abuse of CPU-limited HF Space video upload | Explicit origin `https://baiz1d.github.io` only; wildcard rejected in `get_allowed_origins()`. |
| Overly broad CI permissions | Supply-chain escalation | Pin explicit minimal `permissions:` block in both `.github/workflows/deploy-pages.yml` and `.github/workflows/sync-hf-space.yml`. |

---

## Sources

### Primary (Verified Directly in Codebase & Environment)
- `frontend/vite.config.ts`, `frontend/index.html`, `frontend/package.json`
- `frontend/src/engine/onnxWorker.ts`, `frontend/src/engine/onnxPredictor.ts`, `frontend/src/perception/poseTracker.ts`
- `frontend/src/api/tier2Client.ts`, `frontend/src/hooks/useVideoAnalysis.ts`, `frontend/src/components/VideoAnalysisDock.tsx`, `frontend/src/i18n/translations.ts`
- `frontend/scripts/check-bundle-budget.mjs`, `frontend/scripts/sync-assets.mjs`
- `frontend/playwright.config.ts`, `frontend/e2e/helpers/navigation.ts`, `frontend/e2e/jargon-guardrail.spec.ts`
- `src/api/main.py`, `src/api/routes/model.py`, `src/api/routes/video.py`, `tests/test_api.py`
- Local git/gh environment (`gh auth status`, `git status`, `git worktree list`, `git branch -a`, `du -sh`)

### Secondary (Official Docs via Web Search)
- Gradio `gr.mount_gradio_app` + FastAPI + Uvicorn on port `7860` for Hugging Face Spaces (`sdk: gradio`)
- Vite `base` + `import.meta.env.BASE_URL` in ES module Web Workers + `vite-plugin-pwa` subpath `manifest` & `workbox.navigateFallback`

---

## Metadata

**Confidence breakdown:**
- Subpath PWA & Playwright compatibility: HIGH (every file inspected; exact traps identified)
- HF Spaces Gradio SDK + FastAPI mount: HIGH (verified `src/api/` has zero heavy ML imports; exact `models/onnx/manifest.json` path confirmed)
- Cold-start wake-up UX: HIGH (exact hooks, UI components, and 4-language dictionary inspected)
- GitHub repo hygiene & CI workflows: HIGH (verified local git status, worktrees, `gh auth status` SSH protocol, and artifact sizes)

**Research date:** 2026-12-11
**Valid until:** 2027-01-11
