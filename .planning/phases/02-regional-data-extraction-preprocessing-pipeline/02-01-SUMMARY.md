---
phase: 02-regional-data-extraction-preprocessing-pipeline
plan: 01
subsystem: data-pipeline
tags:
  - data
  - ingestion
  - roster
  - loader
  - sea
  - security
requires: []
provides:
  - master-player-roster
  - regional-sea-loader
  - wave-0-environment
affects:
  - 02-02
  - 02-03
tech-stack:
  added:
    - pandas
    - pyarrow
    - numpy
    - scikit-learn
    - pytest
  patterns:
    - ASVS Level 1 path sanitization (resolved.is_relative_to)
    - Safe AST literal evaluation for projection matrices (no eval)
    - Curated player dictionary with ISO-3 country and handedness attributes
key-files:
  created:
    - pyproject.toml
    - src/__init__.py
    - src/data/__init__.py
    - src/data/roster.py
    - src/data/loader.py
    - tests/fixtures/mock_match/match.csv
    - tests/fixtures/mock_match/homography.csv
    - tests/fixtures/mock_match/set/mock_sea_match/set1.csv
    - tests/fixtures/mock_match/set/mock_non_sea_match/set1.csv
    - tests/test_data_pipeline.py
    - data/processed/.gitkeep
key-decisions:
  - D-01: Ingest all singles matches featuring at least one Southeast Asian player (INA, MAS, THA) from ShuttleSet and ShuttleSet22.
  - D-02: Extract strokes from both players in every included match, tagging each sample with player nationality.
  - D-03: Maintain curated 43-player registry in src/data/roster.py raising UnmappedPlayerError on unrecognized names.
requirements-completed:
  - DATA-01
duration: 7 min
completed: 2026-11-12T12:36:00Z
---

# Phase 02 Plan 01: Master Player Roster, Environment Setup & Regional SEA Data Loader Summary

Established the foundational Python 3.12 data engineering tier, synthetic mock fixtures, master 43-player roster registry with ISO-3 country codes and handedness, and the regional extraction loader filtering 42 unique Southeast Asian matches from ShuttleSet and ShuttleSet22 with ASVS Level 1 path security.

## Key Accomplishments

1. **Wave 0 Environment & Fixture Setup**:
   - Initialized Python 3.12 virtual environment via `uv` with `pandas`, `pyarrow`, `numpy`, `scikit-learn`, and `pytest`.
   - Configured `pyproject.toml` with `pythonpath = ["."]` and pytest options.
   - Built sub-second synthetic mock fixtures (`tests/fixtures/mock_match/`) featuring SEA and non-SEA matches with realistic 4-stroke rally sequences.

2. **Master Player Roster (`src/data/roster.py`)**:
   - Registered 43 unique world-elite badminton athletes across 13 countries, including all 11 Southeast Asian players (`Anthony Sinisuka Ginting`, `Jonatan Christie`, `Chico Aura Dwi Wardoyo`, `Gregoria Mariska Tunjung`, `Lee Zii Jia`, `Liew Daren`, `Kunlavut Vitidsarn`, `Ratchanok Intanon`, `Busanan Ongbamrungphan`, `Pornpawee Chochuwong`, `Supanida Katethong`).
   - Mapped left-handed players (`dominant_hand == 'L'`) for downstream geometric mirroring (D-13).
   - Enforced strict `UnmappedPlayerError` exception handling preventing unvetted data ingress (D-03).

3. **Regional Data Loader & Security Controls (`src/data/loader.py`)**:
   - Implemented `sanitize_path()` preventing directory traversal attacks via `Path.is_relative_to` assertions (T-02-01).
   - Mandated `ast.literal_eval` for parsing 3x3 homography projection matrices with zero occurrences of raw `eval()` (T-02-03).
   - Scanned and deduplicated matches from both `ShuttleSet` (18 SEA matches) and `ShuttleSet22` (28 SEA matches), correctly deduplicating 4 overlapping matches to yield exactly 42 unique SEA matches.
   - Built `load_match_raw_rallies()` replacing anonymous `'A'` and `'B'` tags with canonical athlete identities.

## Verification Results

- All 8 unit and integration tests in `tests/test_data_pipeline.py` passed in 1.55s.
- Tested against full `external/CoachAI-Projects/` dataset: verified 100% resolution of all 43 players and exact identification of 42 SEA tournament matches.

## Self-Check: PASSED
