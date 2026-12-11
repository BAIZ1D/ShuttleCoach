---
phase: 20-github-repository-hygiene-pwa-github-pages-deployment-cloud-
plan: 02
subsystem: api
tags: [fastapi, cors, gradio, huggingface-spaces, opencv, deployment]

# Dependency graph
requires:
  - phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle-
    provides: Tier-2 FastAPI backend with OpenCV video worker, ONNX manifest endpoint, and pinned port 6251
provides:
  - Explicit CORS allowlist permitting https://baiz1d.github.io alongside localhost dev origins while rejecting wildcard *
  - Slim Hugging Face Spaces Gradio SDK + FastAPI bundle (deploy/hf_space/) for BA1Z1D/shuttlecoach-api
  - Allowlist-based staging and HfApi upload script (scripts/sync_hf_space.py) with --stage-only verification
affects: [20-03-PLAN, 20-04-PLAN, github-actions-ci, hf-space-deployment]

# Tech tracking
tech-stack:
  added: [gradio]
  patterns: [gr.mount_gradio_app root mount over FastAPI, allowlist-only Space staging with lazy HfApi import]

key-files:
  created:
    - deploy/hf_space/README.md
    - deploy/hf_space/app.py
    - deploy/hf_space/requirements.txt
    - scripts/sync_hf_space.py
  modified:
    - src/api/main.py
    - tests/test_api.py

key-decisions:
  - "Mounted minimal Gradio status page at / via gr.mount_gradio_app(fastapi_app, demo, path='/') on 0.0.0.0:7860 while keeping local FastAPI pinned to 127.0.0.1:6251"
  - "Used strict allowlist staging in scripts/sync_hf_space.py with lazy huggingface_hub import so --stage-only dry-runs work offline without hub dependencies and zero secrets/caches can leak"

patterns-established:
  - "HF Space runtime bundle excludes PyTorch/LightGBM/pandas/scikit-learn to stay lightweight on free-tier CPU basic"
  - "CORS allowlist explicitly enumerates trusted origins (localhost + https://baiz1d.github.io) with allow_credentials=False and wildcard * rejection"

requirements-completed:
  - D-04
  - D-05
  - D-06
  - D-11
  - D-12

# Metrics
duration: 2 min
completed: 2026-12-11
---

# Phase 20 Plan 02: Tier-2 CORS Hardening & Hugging Face Space Bundle Summary

**Explicit GitHub Pages CORS allowlist (`https://baiz1d.github.io`), slim Gradio+FastAPI Hugging Face Space bundle (`deploy/hf_space/`), and allowlist-based staging/upload script (`scripts/sync_hf_space.py`) targeting `BA1Z1D/shuttlecoach-api`.**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-11T01:06:15Z
- **Completed:** 2026-12-11T01:08:05Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Appended `https://baiz1d.github.io` to `DEFAULT_ALLOWED_ORIGINS` in `src/api/main.py` while preserving `DEFAULT_API_PORT = 6251`, `allow_credentials=False`, and wildcard `*` rejection, backed by new automated CORS preflight, GET, untrusted-origin, and wildcard rejection tests in `tests/test_api.py`.
- Created the slim Hugging Face Spaces Gradio SDK bundle under `deploy/hf_space/` (`README.md` with `sdk: gradio` YAML frontmatter, runtime-only `requirements.txt` excluding PyTorch/LightGBM/pandas/scikit-learn, and `app.py` mounting `src.api.main:app` via `gr.mount_gradio_app` on `0.0.0.0:7860` with live health status, `model_version`, PWA link, and `/docs` link).
- Built `scripts/sync_hf_space.py` with explicit allowlist staging (`README.md`, `app.py`, `requirements.txt`, `src/__init__.py`, `src/api/**` excluding `__pycache__`/bytecode, `models/onnx/manifest.json`), `--stage-only` dry-run verification, and lazy `huggingface_hub.HfApi.upload_folder` sync to `BA1Z1D/shuttlecoach-api`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add https://baiz1d.github.io to CORS allowlist and create deploy/hf_space Gradio+FastAPI bundle (D-04, D-05, D-06, D-12)** - `16a7a84` (feat)
2. **Task 2: Build Hugging Face Space staging and upload script scripts/sync_hf_space.py (D-11)** - `04ec4ce` (feat)

## Files Created/Modified
- `src/api/main.py` - Added `https://baiz1d.github.io` to `DEFAULT_ALLOWED_ORIGINS` (port remains pinned to `6251`).
- `tests/test_api.py` - Added `test_cors_allows_github_pages_origin_and_blocks_untrusted` and `test_allowed_origins_rejects_wildcard_and_port_pinned_6251`.
- `deploy/hf_space/README.md` - Hugging Face Spaces YAML frontmatter (`sdk: gradio`, `sdk_version: 5.29.1`, `app_file: app.py`) and service links.
- `deploy/hf_space/requirements.txt` - Slim runtime dependencies (`fastapi`, `uvicorn[standard]`, `pydantic`, `numpy`, `opencv-python-headless`, `gradio`).
- `deploy/hf_space/app.py` - Minimal Gradio status landing page mounted at `/` over `src.api.main:app` serving on `0.0.0.0:7860`.
- `scripts/sync_hf_space.py` - Allowlist staging and `HfApi.upload_folder` deployment helper for `BA1Z1D/shuttlecoach-api`.

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- `.venv/bin/pytest tests/test_api.py tests/test_cv_worker.py -q`: **40 passed** (exit 0)
- `.venv/bin/python -m py_compile deploy/hf_space/app.py`: **passed** (exit 0)
- `.venv/bin/python scripts/sync_hf_space.py --stage-only`: **passed** (exit 0), staged 13 allowlisted files (`README.md`, `app.py`, `models/onnx/manifest.json`, `requirements.txt`, `src/__init__.py`, `src/api/**`), zero `__pycache__`/`.pyc`/`.planning`/`.env`/binary model weights.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required in this plan (HF Space creation and `HF_TOKEN` secret setup are handled in Plan 20-04).

## Next Phase Readiness
- Ready for Plan 20-03 (GitHub Actions CI/CD workflows invoking `scripts/sync_hf_space.py` and deploying GitHub Pages).

## Self-Check: PASSED

---
*Phase: 20-github-repository-hygiene-pwa-github-pages-deployment-cloud-*
*Completed: 2026-12-11*
