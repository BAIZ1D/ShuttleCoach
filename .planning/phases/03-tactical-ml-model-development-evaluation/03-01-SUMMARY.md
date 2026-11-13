---
phase: 03-tactical-ml-model-development-evaluation
plan: 01
subsystem: ml-models
tags: [lightgbm, pydantic, pytest, stroke-classifier, data-contracts]

# Dependency graph
requires:
  - phase: 02-regional-data-extraction-preprocessing-pipeline
    provides: Preprocessed train/val/test parquet splits with 10-class core stroke labels, metric coordinates, and regional ISO tags
provides:
  - Wave 0 test scaffold in tests/test_models.py and models/ artifact directory
  - Pydantic v2 contracts (TacticalQuery, CandidateRecommendation, TacticalRecommendation) with physical envelope clamping and serve sentinel logic
  - Trained LightGBM TacticalStrokeClassifier (models/stroke_classifier.txt) achieving 95.37% validation Top-3 accuracy
affects: [03-02, 03-03, 04-01, 06-01]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Pydantic v2 @model_validator clamping to 1.0m run-off envelope with near-court invariance"
    - "Smoothed inverse sqrt class frequency weighting (w_c ~ 1/sqrt(N_c)) normalized to mean 1.0"
    - "Deterministic validation grid search over num_leaves and learning_rate"

key-files:
  created:
    - src/models/__init__.py
    - src/models/schema.py
    - src/models/stroke.py
    - models/stroke_classifier.txt
    - tests/test_models.py
  modified: []

key-decisions:
  - "Selected num_leaves=31 and learning_rate=0.03 via deterministic validation grid search maximizing Top-3 accuracy (95.37%)"
  - "Handled both LGBMClassifier and reloaded lgb.Booster in TacticalStrokeClassifier.predict_proba with explicit row-wise simplex normalization"

patterns-established:
  - "Serve sentinel pattern: ball_round == 1 forces incoming_core_type_code=10, incoming_landing_zone=0, and copies player coordinates"
  - "Near-court invariance: active player clamped to y <= 6.60m, opponent clamped to y >= 6.80m"

requirements-completed: [MODEL-01]

# Metrics
duration: 4min
completed: 2026-11-13
---

# Phase 3 Plan 01: Tactical Stroke Classifier, Pydantic v2 Contracts & Wave 0 Test Scaffold Summary

**Initialized the `src/models/` package and Wave 0 test suite, implemented strict Pydantic v2 tactical data contracts with physical coordinate clamping, and trained the LightGBM `TacticalStrokeClassifier` achieving 95.37% validation Top-3 accuracy.**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-11-13T00:11:50Z
- **Completed:** 2026-11-13T00:15:00Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments
- Created `models/` artifact directory, `src/models/__init__.py`, and Wave 0 test scaffold in `tests/test_models.py`.
- Implemented `TacticalQuery`, `CandidateRecommendation`, and `TacticalRecommendation` in `src/models/schema.py` with 1.0m physical run-off clamping (`[-1.0, 6.18] x [-1.0, 14.4]`), near-court invariance (`player_y_m <= 6.60`, `opponent_y_m >= 6.80`), and `ball_round == 1` serve sentinel logic (`incoming_core_type_code = 10`, `incoming_landing_zone = 0`).
- Implemented and trained `TacticalStrokeClassifier` in `src/models/stroke.py` with smoothed square-root inverse class weighting and deterministic grid search (`num_leaves=31`, `learning_rate=0.03`), achieving **56.31% Top-1**, **95.37% Top-3**, and **0.5052 Macro-F1** on `data/processed/val.parquet`, and saved `models/stroke_classifier.txt`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Initialize Wave 0 test scaffold and models package** - `2295223` (test)
2. **Task 2: Implement Pydantic v2 tactical data contracts and clamping** - `8c2309a` (feat)
3. **Task 3: Implement and train LightGBM TacticalStrokeClassifier** - `bed970b` (feat)

## Files Created/Modified
- `src/models/__init__.py` - Package initialization for tactical ML models
- `src/models/schema.py` - Pydantic v2 schemas (`TacticalQuery`, `CandidateRecommendation`, `TacticalRecommendation`) and court boundary constants
- `src/models/stroke.py` - `TacticalStrokeClassifier` with 17-feature engineering, smoothed class weighting, grid search, save/load, and CLI training entrypoint
- `models/stroke_classifier.txt` - Serialized LightGBM booster trained on `data/processed/train.parquet`
- `tests/test_models.py` - Automated pytest suite covering Pydantic validation, serve sentinel, probability simplex, and Top-3 ranking

## Decisions Made
- Handled both `lgb.LGBMClassifier` and reloaded `lgb.Booster` seamlessly inside `TacticalStrokeClassifier.predict_proba()` and `save()`, ensuring identical inference behavior before and after disk serialization.
- Normalized smoothed inverse sqrt class weights by the mean of class weights (`w_c / mean_w`) as specified in `03-PATTERNS.md`.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `models/stroke_classifier.txt` and `src/models/schema.py` are ready for Plan `03-02` (Dual-Target Landing MLP and Rally Win-Probability Regressor) and Plan `03-03` (Tactical Policy Engine and Evaluation Suite).

## Self-Check: PASSED
- `models/stroke_classifier.txt` exists and is non-empty.
- `/opt/homebrew/bin/uv run pytest tests/test_models.py -v` passed (4/4 tests).
- `/opt/homebrew/bin/uv run python -m src.models.stroke` exited 0 with Top-3 accuracy 95.37% (>= 65.0%).

---
*Phase: 03-tactical-ml-model-development-evaluation*
*Completed: 2026-11-13*
