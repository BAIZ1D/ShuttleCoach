---
phase: 03-tactical-ml-model-development-evaluation
plan: 02
subsystem: ml-models
tags: [pytorch, mps, lightgbm, landing-mlp, win-probability, pytest]

# Dependency graph
requires:
  - phase: 03-tactical-ml-model-development-evaluation
    provides: Wave 0 test scaffold, Pydantic v2 data contracts, and LightGBM TacticalStrokeClassifier (03-01)
provides:
  - PyTorch Dual-Head LandingMLP (src/models/landing.py) trained on Apple Silicon MPS achieving 71.28% validation Top-2 zone accuracy (models/landing_mlp.pt)
  - LightGBM RallyWinProbabilityEstimator (src/models/win_prob.py) trained on gamma=0.90 temporal discounted rewards achieving 0.5399 Pearson r and 0.0647 MSE (models/win_predictor.txt)
  - Numerical stability, MPS/CPU fallback, and serialization integrity tests in tests/test_models.py
affects: [03-03, 04-01, 06-01]

# Tech tracking
tech-stack:
  added: [torch, lightgbm]
  patterns:
    - "Dual-head PyTorch MLP (42->128->64->32) with learnable dim=8 categorical embeddings, LayerNorm, GELU, and SmoothL1 + CrossEntropy multi-task loss"
    - "Apple Silicon MPS device selection with pin_memory=False and weights_only=True checkpoint loading"
    - "macOS arm64 libomp guard in src/models/__init__.py (KMP_DUPLICATE_LIB_OK=TRUE, OMP_NUM_THREADS=1, lightgbm pre-imported before torch)"

key-files:
  created:
    - src/models/landing.py
    - src/models/win_prob.py
    - models/landing_mlp.pt
    - models/win_predictor.txt
  modified:
    - src/models/__init__.py
    - tests/test_models.py
    - pyproject.toml
    - uv.lock

key-decisions:
  - "Used CosineAnnealingLR over 15 epochs with SmoothL1 (weight 2.0) + CrossEntropy (weight 0.5) and grad norm clipping (1.0) for LandingMLP"
  - "Pre-loaded lightgbm with KMP_DUPLICATE_LIB_OK=TRUE and OMP_NUM_THREADS=1 in src/models/__init__.py to prevent macOS arm64 OpenMP segfaults when PyTorch and LightGBM share a process"

patterns-established:
  - "Zero-centered [-1, 1] continuous coordinate target scaling for stable PyTorch regression"
  - "Booster feature-count validation on RallyWinProbabilityEstimator.load()"

requirements-completed: [MODEL-02, MODEL-03]

# Metrics
duration: 9min
completed: 2026-11-13
---

# Phase 3 Plan 02: Dual-Head Landing Location MLP & Temporal Win Probability Regressor Summary

**Implemented and trained the PyTorch Dual-Head `LandingMLP` on Apple Silicon MPS (71.28% validation Top-2 zone accuracy) and the LightGBM `RallyWinProbabilityEstimator` on temporal discounted rewards (0.5399 Pearson r, 0.0647 MSE), verified by 10 passing tests.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-11-13T00:15:51Z
- **Completed:** 2026-11-13T00:25:17Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- Implemented `LandingDataset` and `LandingMLP` in `src/models/landing.py` with learnable 8-dim categorical embeddings (`inc_type`, `inc_zone`, `player_iso`, `cand_stroke`), 3-layer LayerNorm+GELU backbone, and dual heads (`head_coords`, `head_zone`), trained 15 epochs on `mps` to **71.28% Top-2 zone accuracy** and **1.553m mean distance error** (`models/landing_mlp.pt`).
- Implemented `RallyWinProbabilityEstimator` in `src/models/win_prob.py` with 25 tabular + geometric displacement features (`dx_opp`, `dy_opp`, `dist_opp`, `dist_t_player`, `dist_t_opponent`, `opp_disp_to_landing`), achieving **0.5399 Pearson r** (>= 0.40 gate) and **0.0647 MSE** (<= 0.08 gate) on `data/processed/val.parquet` (`models/win_predictor.txt`).
- Added 6 new automated tests in `tests/test_models.py` covering `LandingMLP` forward shapes, CPU/MPS fallback, extreme-coordinate finiteness (`T-03-03`), `RallyWinProbabilityEstimator` `[0.0, 1.0]` bounds, closing-stroke monotonicity, and disk serialization integrity (`T-03-04`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement and train Dual-Head LandingMLP on Apple Silicon MPS** - `ede4526` (feat)
2. **Task 2: Implement and train LightGBM RallyWinProbabilityEstimator** - `2da788c` (feat)
3. **Task 3: Verify numerical stability and serialization integrity** - `5ac1230` (test)

## Files Created/Modified
- `src/models/landing.py` - `LandingDataset`, `LandingMLP`, `evaluate_landing_model`, `train_landing_model`, and CLI entrypoint
- `src/models/win_prob.py` - `RallyWinProbabilityEstimator` with 25-feature preparation, `fit`/`predict`/`save`/`load`, and CLI entrypoint
- `models/landing_mlp.pt` - Best validation checkpoint for `LandingMLP` (73 KB)
- `models/win_predictor.txt` - Serialized LightGBM booster for `RallyWinProbabilityEstimator`
- `src/models/__init__.py` - Package initialization with macOS arm64 OpenMP (`libomp`) guard
- `tests/test_models.py` - Expanded Wave 1 + Wave 2 test suite (10 tests total)
- `pyproject.toml`, `uv.lock` - Dependency metadata synced in workspace

## Decisions Made
- Used `CosineAnnealingLR` over 15 epochs with `clip_grad_norm_(max_norm=1.0)` and `weights_only=True` in `LandingMLP.load()`.
- Added `KMP_DUPLICATE_LIB_OK=TRUE`, `OMP_NUM_THREADS=1`, and pre-loaded `lightgbm` before `torch` in `src/models/__init__.py` to eliminate macOS arm64 OpenMP runtime conflicts.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Resolved macOS arm64 OpenMP (`libomp`) segfault/deadlock between PyTorch and LightGBM**
- **Found during:** Task 2 & Task 3 (`pytest tests/test_models.py`)
- **Issue:** Importing `torch` and `lightgbm` in the same Python process on macOS arm64 caused a SIGSEGV (exit 139) / OpenMP deadlock in `lgb.Booster(model_file=...)` and `LandingMLP` forward passes.
- **Fix:** Configured `os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")`, `os.environ.setdefault("OMP_NUM_THREADS", "1")`, and pre-imported `lightgbm` in `src/models/__init__.py` before any submodule imports `torch`.
- **Files modified:** `src/models/__init__.py`, `tests/test_models.py`
- **Verification:** `/opt/homebrew/bin/uv run pytest tests/test_models.py -v` passed all 10 tests in 7.93s without environment variable prefixes.
- **Committed in:** `2da788c` and `5ac1230`

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Essential for mixed PyTorch + LightGBM execution on macOS Apple Silicon; no scope creep.

## Issues Encountered
- Transient disk-full condition on `/System/Volumes/Data` during Task 2 testing was resolved by the user clearing disk space, after which all training and test commands completed cleanly.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `models/landing_mlp.pt` and `models/win_predictor.txt` are trained, verified, and ready for Plan `03-03` (`TacticalPolicyEngine` and `evaluate.py`).

## Self-Check: PASSED
- `models/landing_mlp.pt` and `models/win_predictor.txt` exist and are non-empty.
- `/opt/homebrew/bin/uv run pytest tests/test_models.py -v` passed (10/10 tests).
- `/opt/homebrew/bin/uv run python -m src.models.landing` exited 0 with Top-2 zone accuracy 71.28% (>= 60.0%).
- `/opt/homebrew/bin/uv run python -m src.models.win_prob` exited 0 with Pearson r 0.5399 (>= 0.40) and MSE 0.0647 (<= 0.08).

---
*Phase: 03-tactical-ml-model-development-evaluation*
*Completed: 2026-11-13*
