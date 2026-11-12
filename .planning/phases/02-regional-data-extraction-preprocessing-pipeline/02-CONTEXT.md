# Phase 2: Regional Data Extraction & Preprocessing Pipeline - Context

**Gathered:** 2026-11-12  
**Status:** Ready for planning  

<domain>
## Phase Boundary

Build a deterministic data ingestion, transformation, and feature engineering pipeline extracting Southeast Asian matches from both `ShuttleSet` and `ShuttleSet22`, performing homography projection to court metric coordinates, standardizing player identities and stroke taxonomies, and generating stratified parquet feature tensors for downstream tactical modeling (Phase 3).

</domain>

<decisions>
## Implementation Decisions

### Filtering Scope & Perspective
- **D-01 (Match Inclusion):** Ingest all singles matches featuring at least one Southeast Asian player (INA, MAS, THA) from `ShuttleSet` and `ShuttleSet22`. Captures ~60+ tournament matches and over 40,000 strokes, exposing the model to world-elite tactical counterplay (e.g. Ginting vs Axelsen, Lee Zii Jia vs Momota, Intanon vs Chen Yufei).
- **D-02 (Dual-Player Regional Conditioning):** Extract strokes from both players in every included match, tagging each sample with player nationality (`INA`, `MAS`, `THA`, `OTHER`). Downstream tactical models (Phase 3, MODEL-04) condition on regional playstyles while learning full bi-directional rally exchanges.
- **D-03 (Master Player Roster):** Maintain a curated lookup dictionary in `src/data/roster.py` mapping raw CoachAI string variations to canonical player name, ISO-3 country code, dominant hand (`R` or `L`), and gender. Unmapped names trigger explicit pipeline exceptions to guarantee data integrity.
- **D-04 (Rally Integrity & Set-Piece Flags):** Enforce strict rally-level integrity: discard an entire rally if any stroke has an annotation flaw or unknown ball type (`未知球種`). Preserve serve and serve-return strokes (ball_round 1 & 2), explicitly annotating them with `is_serve = True` and integer `ball_round` so tactical models distinguish static set-pieces from open rally dynamics.

### Court Coordinate Frame & Invariance
- **D-05 (Canonical Active-Player Perspective):** Horizontally and vertically normalize/flip spatial coordinates (180° rotation when necessary) so that the current acting player is always positioned in the near court ($y \in [0, 6.7\text{m}]$) hitting towards the opponent in the far court ($y \in [6.7\text{m}, 13.4\text{m}]$). This provides rotational invariance, doubles effective spatial sample density, and matches the mobile PWA view orientation (BOARD-01/02).
- **D-06 (Dual Unit Representation):** Export both physical court metric meters ($x \in [0, 5.18\text{m}], y \in [0, 13.4\text{m}]$) and unit-normalized floats ($x/5.18, y/13.4 \in [0.0, 1.0]$) in the parquet schema. Provides immediate flexibility for PyTorch/LightGBM feature normalization and zero-conversion SVG rendering in the PWA.
- **D-07 (Standard 9-Zone Target Grid + Out):** Discretize landing zones into the standard CoachAI $3 \times 3$ grid on the opponent's half (Zones 1-9: Front L/C/R, Mid L/C/R, Rear L/C/R) with class 10 designated for out-of-bounds. Aligns 1:1 with CoachAI ground truth and intuitive youth coaching callouts.
- **D-08 (1.0-Meter Perimeter Buffer):** Allow projected coordinates within a 1.0m run-off perimeter around the court lines ($[-1.0\text{m}, 6.18\text{m}] \times [-1.0\text{m}, 14.4\text{m}]$). Captures authentic out-of-bounds shuttle landing points and deep/wide player defensive retrievals, while clamping extreme camera perspective warping artifacts (>2.0m).

### Stroke Taxonomy & Modifier Encoding
- **D-09 (Dual-Layer Taxonomy):** Standardize Chinese stroke labels into 10 core BWF tactical classes (`smash`, `drop`, `clear`, `drive`, `net shot`, `lob`, `push/rush`, `defensive shot`, `short service`, `long service`) as the primary ML target, while preserving the exact 18-variant detail in an auxiliary `detailed_type` column for fine-grained analysis.
- **D-10 (Biomechanical Execution Modifiers):** Encode `is_backhand` (0/1), `is_aroundhead` (0/1), and `hit_height` (1=overhead, 2=underhand) as explicit state features for incoming and executed strokes without multiplying target classification cardinality.
- **D-11 (Temporal Discounted Win Value):** Precalculate `is_rally_winner` (1/0), `strokes_remaining` ($T-t$), and temporal discounted reward ($R_t = \pm 1 \cdot \gamma^{(T-t)}$ with $\gamma = 0.90$) directly in feature tensors for instant training of the MODEL-03 win-probability estimator.
- **D-12 (Match Pressure & Score Context):** Engineer `acting_score`, `opponent_score`, `score_differential` (`acting_score - opponent_score`), `is_game_point` (≥20 points), and `set_number` to enable pressure-sensitive tactical modeling.

### Handedness Symmetry
- **D-13 (Dominant-Hand Geometric Mirroring):** Horizontally mirror $X$ coordinates ($x_{new} = 5.18 - x_{old}$) and transpose grid columns ($1 \leftrightarrow 3, 4 \leftrightarrow 6, 7 \leftrightarrow 9$) when the active player is left-handed (e.g. Kento Momota). Standardizes all tactical interactions into a canonical "forehand vs backhand" space, with an explicit boolean flag `is_mirrored_handedness` stored in parquet.

### Missing Coordinates & Rally Lengths
- **D-14 (Zero Tolerance on Missing Coordinates):** Discard any rally containing NaN or missing continuous coordinates for player, opponent, or landing positions. Enforces 100% human-annotated ground truth with zero synthetic interpolation artifacts.
- **D-15 (Natural Rally Length & Horizon Cap):** Retain all rallies with length ≥2 strokes (preserving authentic match scoring dynamics, serve-kills, and short errors). Cap the temporal discount calculation at a 20-stroke horizon ($\gamma^{\min} \approx 0.12$) to avoid vanishing numerical gradients in marathon rallies (>40 strokes).

### Dataset Split, Schema & Pipeline Architecture
- **D-16 (Grouped Match-Level Stratified Split):** Partition data into 70% Train / 15% Validation / 15% Test grouped strictly by tournament match (`match_id`). Ensures zero rally bleeding across splits, stratified by player nationality to balance INA, MAS, and THA representation.
- **D-17 (Parquet & Metadata Serialization):** Serialize datasets as `train.parquet`, `val.parquet`, and `test.parquet` in `data/processed/`, accompanied by `metadata.json` documenting class mappings, normalization statistics (mean, std, min, max), and roster mappings.
- **D-18 (Single-Exchange Markovian State):** Feature vectors structure an immediate $K=1$ lag state (incoming stroke type, incoming landing $(x, y)$, current player $(x, y)$, opponent $(x, y)$), directly matching the mobile PWA interactive input capabilities (BOARD-02/03).
- **D-19 (Modular Package Architecture & CLI):** Build a modular Python package under `src/data/` (`roster.py`, `homography.py`, `cleaner.py`, `features.py`, `splitter.py`, `pipeline.py`) with Typer/Argparse CLI (`--raw-dir`, `--out-dir`, `--seed 42`) and automatic `manifest.json` generation (row counts, class distributions, SHA-256 hashes).
- **D-20 (Automated Pytest Quality Gate):** Implement an automated pytest test suite in `tests/test_data_pipeline.py` verifying coordinate boundary assertions, homography matrix invertibility ($\det(H) \neq 0$), zero unhandled nulls, 100% stroke/grid mapping coverage, and zero match leakage across splits.

### The Agent's Discretion
- Exact naming and organization of internal helper functions and PyArrow serialization options.
- Specific random state seed defaults (e.g. seed 42) for deterministic match shuffling and reproducible splits.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specifications & Architecture
- `.planning/specs/SRS.md` — Section 3.2.1 Data Ingestion & Preprocessing Subsystem (DATA-01 to DATA-05 requirements, homography equations, and coordinate frames)
- `.planning/specs/DIAGRAMS.md` — Section 2 System Architecture & Component Diagram, Section 3.4 Data Flow Diagrams (DFD Level 0 & Level 1)
- `.planning/PROJECT.md` — Core value, regional player target roster, and UN SDG 4/10 alignment
- `.planning/REQUIREMENTS.md` — DATA-01, DATA-02, DATA-03, DATA-04, DATA-05 requirement definitions
- `.planning/ROADMAP.md` — Phase 2 success criteria and dependencies

### Datasets & Reference Transformations
- `external/CoachAI-Projects/ShuttleSet/set/match.csv` — ShuttleSet match metadata (tournament, round, winner, loser, duration)
- `external/CoachAI-Projects/ShuttleSet/set/homography.csv` — ShuttleSet homography projection matrices (3x3 projective transformation matrices)
- `external/CoachAI-Projects/CoachAI-Challenge-IJCAI2023/ShuttleSet22/set/match.csv` — ShuttleSet22 match metadata
- `external/CoachAI-Projects/CoachAI-Challenge-IJCAI2023/ShuttleSet22/set/homography.csv` — ShuttleSet22 homography matrices
- `external/CoachAI-Projects/CoachAI-Challenge-IJCAI2023/ShuttleSet22/preprocess_data.py` — CoachAI reference preprocessing implementation (homography multiplication and baseline Chinese stroke mappings)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `external/CoachAI-Projects/ShuttleSet/set/`: 43 directory trees with human-annotated CSV rally sequences.
- `external/CoachAI-Projects/CoachAI-Challenge-IJCAI2023/ShuttleSet22/set/`: 60 expanded 2022 tournament match directories.
- `external/CoachAI-Projects/CoachAI-Challenge-IJCAI2023/ShuttleSet22/preprocess_data.py`: Reference matrix multiplication logic $p_{real} = H \cdot p_{pixel} / p_{real}[2]$.

### Established Patterns
- Canonical Rotational Invariance: Normalizing player position to the bottom half court for doubling data efficiency.
- Dual Representation: Parquet with both physical metric meters and normalized unit space $[0.0, 1.0]$.
- Deterministic Roster Registry: Eliminating spelling variants across tournaments via ISO-3 normalized player dictionaries.

### Integration Points
- `src/data/`: Clean Python package housing extraction and transformation modules.
- `data/processed/`: Target destination for `train.parquet`, `val.parquet`, `test.parquet`, `metadata.json`, and `manifest.json`.
- `tests/test_data_pipeline.py`: Automated Pytest verification suite.

</code_context>

<specifics>
## Specific Ideas

- SEA Target Players: Anthony Sinisuka Ginting (INA), Jonatan Christie (INA), Chico Aura Dwi Wardoyo (INA), Gregoria Mariska Tunjung (INA), Lee Zii Jia (MAS), Liew Daren (MAS), Kunlavut Vitidsarn (THA), Ratchanok Intanon (THA), Busanan Ongbamrungphan (THA), Pornpawee Chochuwong (THA).
- Match Inclusion: Keep all matches where either player is from INA, MAS, or THA (~60+ matches) to capture elite counterplay against Axelsen, Momota, Chou Tien Chen, and Chen Yufei.
- BWF Court Dimensions: Official singles court of 5.18m width × 13.4m length with net at $y = 6.7\text{m}$.
- Temporal Value: Discount factor $\gamma = 0.90$ with a 20-stroke horizon cap.

</specifics>

<deferred>
## Deferred Ideas

- In-browser real-time TrackNet/YOLO video computer vision: Excluded from v1; staged for v2 backend processing (CV-01).
- Doubles Match Analytics: ShuttleSet singles dataset only; doubles tactical modeling deferred to future releases.
- Multi-Step Sequence Models (RNN/Transformer): Markovian $K=1$ lag selected for v1 to ensure sub-50ms client Wasm inference; sliding sequence windows deferred to future research phases.

</deferred>

---

*Phase: 2-Regional Data Extraction & Preprocessing Pipeline*  
*Context gathered: 2026-11-12*
