---
status: complete
phase: 02-regional-data-extraction-preprocessing-pipeline
source:
  - 02-01-SUMMARY.md
  - 02-02-SUMMARY.md
  - 02-03-SUMMARY.md
started: 2026-11-12T12:51:00Z
updated: 2026-11-12T12:52:10Z
---

## Current Test

[testing complete]

## Tests

### 1. Cold Start Data Pipeline Execution
expected: Running `/opt/homebrew/bin/uv run python -m src.data.pipeline --raw-dir external/CoachAI-Projects --out-dir data/processed --seed 42` boots cleanly from scratch, ingests all 42 Southeast Asian tournament matches, applies atomic cleaning and feature engineering, and serializes train.parquet, val.parquet, test.parquet, metadata.json, and manifest.json without errors.
result: pass

### 2. Master Player Roster Resolution & Security
expected: Player lookup via `src/data/roster.py` resolves all 43 tournament athletes across 13 countries (including 11 SEA athletes across INA, MAS, THA) with ISO-3 country codes and handedness attributes (e.g. Anthony Sinisuka Ginting is INA/R, Kento Momota is JPN/L). Unmapped player names strictly raise `UnmappedPlayerError`.
result: pass

### 3. Metric Court Homography & Canonical Perspective Invariance
expected: Coordinate transformations in `src/data/homography.py` map raw camera pixels to official BWF metric court dimensions (5.18m x 13.40m) with 1.0m perimeter buffer. Active player is rotated 180° so they are always situated in near court ($y \in [0, 6.70\text{m}]$), left-handed players are mirrored horizontally ($x_{new} = 5.18 - x_{old}$), and opponent landing points discretize into Zones 1–9 (Zone 10 for out-of-bounds).
result: pass

### 4. Atomic Rally Cleaning & 10-Class BWF Taxonomy Mapping
expected: Atomic rally cleaning in `src/data/cleaner.py` purges the entire rally if any single stroke contains an annotator flaw, unknown ball type (`未知球種`), missing coordinate, or rally length $< 2$. Standardizes CoachAI stroke labels into 10 core BWF tactical classes with zero unmapped types and zero nulls in spatial coordinates.
result: pass

### 5. Markovian Lag State (K=1) & Temporal Win Valuation
expected: Feature engineering in `src/data/features.py` constructs single-exchange Markovian lag state ($K=1$), initial service flag (`is_serve = 1`, `incoming_core_type = 'none'`), match pressure context (score differential, game point flag), and temporal discounted returns ($R_t = \pm 1 \cdot \gamma^{\min(T-t, 20)}$ with $\gamma = 0.90$) producing `target_win_prob \in [0.0, 1.0]` approaching 1.0 for winning sequences.
result: pass

### 6. Grouped Stratified Parquet Artifacts & SHA-256 Manifest
expected: 27,190 clean stroke rows are partitioned 70/15/15 into train.parquet (19,295 rows), val.parquet (4,642 rows), and test.parquet (3,253 rows) grouped strictly by `match_id` with zero match leakage across splits. Generated manifest.json records class distributions, regional representation (THA, INA, MAS, OTHER), and SHA-256 hashes matching files on disk.
result: pass

## Summary

total: 6
passed: 6
issues: 0
pending: 0
skipped: 0

## Gaps

[none yet]
