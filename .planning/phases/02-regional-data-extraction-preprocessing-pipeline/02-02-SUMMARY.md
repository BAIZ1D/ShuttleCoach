---
phase: 02-regional-data-extraction-preprocessing-pipeline
plan: 02
subsystem: spatial-cleaner
tags:
  - homography
  - projection
  - cleaner
  - taxonomy
  - bwf
  - spatial
  - invariance
requires:
  - 02-01
provides:
  - metric-court-projection
  - canonical-spatial-invariance
  - atomic-rally-cleaner
  - bwf-10class-taxonomy
affects:
  - 02-03
tech-stack:
  added: []
  patterns:
    - Invertible projective transformation (det(H) != 0 assertion)
    - Canonical 180° active-player rotation (active always in near court [0, 6.70m])
    - Dominant-hand geometric mirroring for left-handed players (x -> 5.18 - x)
    - 9-zone opponent landing grid with column swap (1<->3, 4<->6, 7<->9)
    - Atomic rally-level purging on annotator flaws, unknown strokes, and NaNs
key-files:
  created:
    - src/data/homography.py
    - src/data/cleaner.py
  modified:
    - tests/test_data_pipeline.py
key-decisions:
  - D-04: Enforce strict atomic rally-level dropping on flaw or unknown ball type (未知球種).
  - D-05: Horizontally and vertically rotate far-court player coordinates (180°) so active player is always in near court (y in [0, 6.70m]).
  - D-06: Export physical metric meters (x_m, y_m) and unit-normalized coordinates (x_norm, y_norm in [0, 1]).
  - D-07: Discretize landing zones into 3x3 grid (Zones 1-9) plus Class 10 for out-of-bounds.
  - D-08: Enforce 1.0m perimeter buffer ([-1.0m, 6.18m] x [-1.0m, 14.40m]).
  - D-09: Map 18 CoachAI Chinese variants to 10 core BWF tactical classes and 18 detailed English descriptors.
  - D-10: Encode biomechanical modifiers (is_backhand, is_aroundhead, hit_height) without multiplying target class cardinality.
  - D-13: Horizontally mirror X coordinates and swap landing grid columns for left-handed players into canonical forehand space.
  - D-14: Zero tolerance on missing coordinates (purge whole rally).
  - D-15: Retain rallies with length >= 2.
requirements-completed:
  - DATA-02
  - DATA-03
duration: 6 min
completed: 2026-11-12T12:41:00Z
---

# Phase 02 Plan 02: Metric Court Homography Projection & Strict Atomic Rally Cleaner Summary

Implemented the metric court spatial transformation engine (`src/data/homography.py`) and strict atomic rally data cleaning pipeline (`src/data/cleaner.py`), enabling canonical perspective invariance, left-handed mirroring, 9-zone target grid discretization, zero-tolerance flaw/unknown purging, and standardized 10-class BWF tactical stroke mapping.

## Key Accomplishments

1. **Spatial Coordinate Transformation Engine (`src/data/homography.py`)**:
   - Developed `project_pixel_to_coachai()` with `SingularMatrixError` protection against division-by-zero singularities (T-02-04).
   - Implemented `coachai_to_canonical_metric()` mapping CoachAI unit space into official BWF singles dimensions ($5.18\text{m} \times 13.40\text{m}$) with sub-0.01m reprojection accuracy on court benchmarks.
   - Enforced 180° active-player near-court rotation (D-05), guaranteeing the acting player is always oriented in $y_m \in [0.0, 6.70\text{m}]$ hitting towards the opponent in the far court ($y_m \in [6.70\text{m}, 13.40\text{m}]$).
   - Enforced 1.0m run-off perimeter buffer boundary clamping ($[-1.0\text{m}, 6.18\text{m}] \times [-1.0\text{m}, 14.40\text{m}]$) (D-08).
   - Built `discretize_landing_zone()` generating discrete classes 1–9 and Class 10 for out-of-bounds.
   - Applied dominant-hand geometric reflection ($x_{new} = 5.18 - x_{old}$) and landing grid column transpositions ($1 \leftrightarrow 3, 4 \leftrightarrow 6, 7 \leftrightarrow 9$) for left-handed athletes (D-13).

2. **Atomic Rally Cleaner & Stroke Taxonomy (`src/data/cleaner.py`)**:
   - Enforced atomic rally-level dropping: any single occurrence of annotator flaw (`flaw.notna()`), unknown ball type (`未知球種`), missing coordinate, or rally length $< 2$ purges the entire rally sequence from the dataset (D-04, D-14, D-15).
   - Standardized stroke taxonomy: mapped Chinese CoachAI strokes into 10 core BWF tactical classes (`smash`, `drop`, `clear`, `drive`, `net shot`, `lob`, `push/rush`, `defensive shot`, `short service`, `long service`) and 18 detailed English descriptors (D-09).
   - Encoded biomechanical modifiers: `is_backhand` (0/1), `is_aroundhead` (0/1), `hit_height` (1/2), `is_serve` (0/1), and `ball_round` (D-04, D-10).

## Verification Results

- All 20 tests in `tests/test_data_pipeline.py` passed in 1.16s.
- Tested on full SEA corpus: verified 0 null rows across spatial coordinates, 100% adherence to 10 BWF tactical classes, and atomic removal of all flawed rallies.

## Self-Check: PASSED
