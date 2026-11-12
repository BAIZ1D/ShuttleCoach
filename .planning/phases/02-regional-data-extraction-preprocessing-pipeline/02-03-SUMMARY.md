---
phase: 02-regional-data-extraction-preprocessing-pipeline
plan: 03
subsystem: feature-engineering-and-serialization
tags:
  - features
  - markovian
  - lag-state
  - splitter
  - stratification
  - parquet
  - manifest
  - serialization
requires:
  - 02-02
provides:
  - markovian-features
  - match-pressure-context
  - temporal-discount-rewards
  - stratified-match-splitter
  - processed-parquet-dataset
affects:
  - 03-01
  - 03-02
  - 03-03
tech-stack:
  added: []
  patterns:
    - Markovian lag state (K=1) representation with serve sentinel initialization
    - Match pressure context (score differential, game point flag, clutch score)
    - Temporal discounted win valuation (gamma=0.90, horizon_cap=20)
    - Grouped match-level stratified dataset partitioning (zero leakage guarantee)
    - Columnar Snappy-compressed Parquet and cryptographic SHA-256 manifest serialization
key-files:
  created:
    - src/data/features.py
    - src/data/splitter.py
    - src/data/pipeline.py
    - data/processed/train.parquet
    - data/processed/val.parquet
    - data/processed/test.parquet
    - data/processed/metadata.json
    - data/processed/manifest.json
  modified:
    - tests/test_data_pipeline.py
key-decisions:
  - D-02: Tag both acting and opponent players with regional ISO codes (INA, MAS, THA, OTHER).
  - D-11: Precalculate temporal discounted return R_t = +/- 1 * gamma^(min(T-t, 20)) and win_prob_target in [0, 1].
  - D-12: Engineer acting_score, opponent_score, differential, and is_game_point for pressure sensitivity.
  - D-15: Cap temporal discount at 20-stroke horizon to avoid vanishing numerical gradients in long rallies.
  - D-16: Partition matches strictly at match_id level (70% Train, 15% Val, 15% Test) stratified by nationality.
  - D-17: Serialize datasets as train.parquet, val.parquet, test.parquet with metadata.json and manifest.json.
  - D-18: Structure single-exchange Markovian state (K=1 lag) directly aligned with mobile PWA inputs.
  - D-19: Build modular CLI pipeline orchestrator with configurable flags (--raw-dir, --out-dir, --seed, --gamma).
  - D-20: Automated Pytest quality gate validating zero nulls, zero leakage, and 100% test coverage.
requirements-completed:
  - DATA-04
  - DATA-05
duration: 8 min
completed: 2026-11-12T12:46:00Z
---

# Phase 02 Plan 03: Markovian Feature Engineering, Stratified Match Splitter & Pipeline Serialization Summary

Completed Phase 2 by implementing Markovian lag state feature engineering (`src/data/features.py`), grouped match-level stratified dataset splitting (`src/data/splitter.py`), end-to-end CLI pipeline orchestration (`src/data/pipeline.py`), and the automated Pytest quality gate (`tests/test_data_pipeline.py`). Serialized 27,190 clean stroke rows across train/val/test Parquets, `metadata.json`, and cryptographic `manifest.json`.

## Key Accomplishments

1. **Markovian Feature Engineering (`src/data/features.py`)**:
   - Engineered $K=1$ Markovian lag state: `incoming_core_type`, `incoming_core_type_code`, `incoming_landing_x_m`, `incoming_landing_y_m`, `incoming_landing_zone`, with initial service stroke properly initialized (`is_serve = 1`, `incoming_core_type = 'none'`, `incoming_landing_zone = 0`) (D-04, D-18).
   - Engineered match pressure context: `acting_score`, `opponent_score`, `score_differential`, `is_game_point` (score $\ge 20$), and `clutch_score` (D-12).
   - Formulated temporal discounted returns: credit assignment $R_t = \pm 1 \cdot \gamma^{\min(T-t, 20)}$ ($\gamma = 0.90$) and `target_win_prob = (R_t + 1) / 2 \in [0.0, 1.0]$ monotonically increasing towards 1.0 for winning sequences and approaching 0.0 for losing sequences (D-11, D-15).
   - Attached dual-player regional conditioning tags: `player_iso` and `opponent_iso` (`INA`, `MAS`, `THA`, `OTHER`) (D-02).

2. **Grouped Match-Level Stratified Dataset Splitter (`src/data/splitter.py`)**:
   - Partitioned matches strictly by `match_id` into 70% Train, 15% Validation, and 15% Test sets (D-16).
   - Stratified across Southeast Asian nationalities (`THA`: 18 matches, `INA`: 16 matches, `MAS`: 8 matches), ensuring all three splits contain balanced regional representation.
   - Enforced strict assertions guaranteeing zero match leakage: $\text{Train} \cap \text{Val} = \emptyset$, $\text{Train} \cap \text{Test} = \emptyset$, and $\text{Val} \cap \text{Test} = \emptyset$ (T-02-07).
   - `partition_dataset()` preserved 100% of rows (27,190) with zero lost or duplicated records.

3. **End-to-End CLI Pipeline & Parquet Serialization (`src/data/pipeline.py`)**:
   - Built CLI tool with `--raw-dir`, `--out-dir`, `--seed`, `--gamma`, and `--horizon-cap` arguments.
   - Serialized `train.parquet` (19,295 rows, 30 matches), `val.parquet` (4,642 rows, 6 matches), and `test.parquet` (3,253 rows, 6 matches) using PyArrow Snappy compression (D-17).
   - Serialized `metadata.json` documenting BWF court geometry, 10 BWF class encodings, normalization statistics, 9-zone landing grid labels, and the 43-player roster summary.
   - Serialized `manifest.json` recording exact row counts, match splits, class distributions, and SHA-256 cryptographic checksums for data supply-chain integrity (T-02-08).

## Verification Results

- All 27 tests in `tests/test_data_pipeline.py` passed with 100% green status in 2.23s.
- Tested complete pipeline on external CoachAI dataset: extracted 27,190 clean rows, verified 0 null values across critical features, verified SHA-256 checksums, and satisfied all DATA-04 and DATA-05 requirements.

## Self-Check: PASSED
