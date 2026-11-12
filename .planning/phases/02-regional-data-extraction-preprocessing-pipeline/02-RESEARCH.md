# Phase 02: Regional Data Extraction & Preprocessing Pipeline - Research

<user_constraints>
## Verbatim Locked Decisions (D-01 through D-20)

- **D-01 (Match Inclusion):** Ingest all singles matches featuring at least one Southeast Asian player (INA, MAS, THA) from `ShuttleSet` and `ShuttleSet22`. Captures ~60+ tournament matches and over 40,000 strokes, exposing the model to world-elite tactical counterplay (e.g. Ginting vs Axelsen, Lee Zii Jia vs Momota, Intanon vs Chen Yufei).
- **D-02 (Dual-Player Regional Conditioning):** Extract strokes from both players in every included match, tagging each sample with player nationality (`INA`, `MAS`, `THA`, `OTHER`). Downstream tactical models (Phase 3, MODEL-04) condition on regional playstyles while learning full bi-directional rally exchanges.
- **D-03 (Master Player Roster):** Maintain a curated lookup dictionary in `src/data/roster.py` mapping raw CoachAI string variations to canonical player name, ISO-3 country code, dominant hand (`R` or `L`), and gender. Unmapped names trigger explicit pipeline exceptions to guarantee data integrity.
- **D-04 (Rally Integrity & Set-Piece Flags):** Enforce strict rally-level integrity: discard an entire rally if any stroke has an annotation flaw or unknown ball type (`未知球種`). Preserve serve and serve-return strokes (ball_round 1 & 2), explicitly annotating them with `is_serve = True` and integer `ball_round` so tactical models distinguish static set-pieces from open rally dynamics.
- **D-05 (Canonical Active-Player Perspective):** Horizontally and vertically normalize/flip spatial coordinates (180° rotation when necessary) so that the current acting player is always positioned in the near court ($y \in [0, 6.7\text{m}]$) hitting towards the opponent in the far court ($y \in [6.7\text{m}, 13.4\text{m}]$). This provides rotational invariance, doubles effective spatial sample density, and matches the mobile PWA view orientation (BOARD-01/02).
- **D-06 (Dual Unit Representation):** Export both physical court metric meters ($x \in [0, 5.18\text{m}], y \in [0, 13.4\text{m}]$) and unit-normalized floats ($x/5.18, y/13.4 \in [0.0, 1.0]$) in the parquet schema. Provides immediate flexibility for PyTorch/LightGBM feature normalization and zero-conversion SVG rendering in the PWA.
- **D-07 (Standard 9-Zone Target Grid + Out):** Discretize landing zones into the standard CoachAI $3 \times 3$ grid on the opponent's half (Zones 1-9: Front L/C/R, Mid L/C/R, Rear L/C/R) with class 10 designated for out-of-bounds. Aligns 1:1 with CoachAI ground truth and intuitive youth coaching callouts.
- **D-08 (1.0-Meter Perimeter Buffer):** Allow projected coordinates within a 1.0m run-off perimeter around the court lines ($[-1.0\text{m}, 6.18\text{m}] \times [-1.0\text{m}, 14.4\text{m}]$). Captures authentic out-of-bounds shuttle landing points and deep/wide player defensive retrievals, while clamping extreme camera perspective warping artifacts (>2.0m).
- **D-09 (Dual-Layer Taxonomy):** Standardize Chinese stroke labels into 10 core BWF tactical classes (`smash`, `drop`, `clear`, `drive`, `net shot`, `lob`, `push/rush`, `defensive shot`, `short service`, `long service`) as the primary ML target, while preserving the exact 18-variant detail in an auxiliary `detailed_type` column for fine-grained analysis.
- **D-10 (Biomechanical Execution Modifiers):** Encode `is_backhand` (0/1), `is_aroundhead` (0/1), and `hit_height` (1=overhead, 2=underhand) as explicit state features for incoming and executed strokes without multiplying target classification cardinality.
- **D-11 (Temporal Discounted Win Value):** Precalculate `is_rally_winner` (1/0), `strokes_remaining` ($T-t$), and temporal discounted reward ($R_t = \pm 1 \cdot \gamma^{(T-t)}$ with $\gamma = 0.90$) directly in feature tensors for instant training of the MODEL-03 win-probability estimator.
- **D-12 (Match Pressure & Score Context):** Engineer `acting_score`, `opponent_score`, `score_differential` (`acting_score - opponent_score`), `is_game_point` (≥20 points), and `set_number` to enable pressure-sensitive tactical modeling.
- **D-13 (Dominant-Hand Geometric Mirroring):** Horizontally mirror $X$ coordinates ($x_{new} = 5.18 - x_{old}$) and transpose grid columns ($1 \leftrightarrow 3, 4 \leftrightarrow 6, 7 \leftrightarrow 9$) when the active player is left-handed (e.g. Kento Momota). Standardizes all tactical interactions into a canonical "forehand vs backhand" space, with an explicit boolean flag `is_mirrored_handedness` stored in parquet.
- **D-14 (Zero Tolerance on Missing Coordinates):** Discard any rally containing NaN or missing continuous coordinates for player, opponent, or landing positions. Enforces 100% human-annotated ground truth with zero synthetic interpolation artifacts.
- **D-15 (Natural Rally Length & Horizon Cap):** Retain all rallies with length ≥2 strokes (preserving authentic match scoring dynamics, serve-kills, and short errors). Cap the temporal discount calculation at a 20-stroke horizon ($\gamma^{\min} \approx 0.12$) to avoid vanishing numerical gradients in marathon rallies (>40 strokes).
- **D-16 (Grouped Match-Level Stratified Split):** Partition data into 70% Train / 15% Validation / 15% Test grouped strictly by tournament match (`match_id`). Ensures zero rally bleeding across splits, stratified by player nationality to balance INA, MAS, and THA representation.
- **D-17 (Parquet & Metadata Serialization):** Serialize datasets as `train.parquet`, `val.parquet`, and `test.parquet` in `data/processed/`, accompanied by `metadata.json` documenting class mappings, normalization statistics (mean, std, min, max), and roster mappings.
- **D-18 (Single-Exchange Markovian State):** Feature vectors structure an immediate $K=1$ lag state (incoming stroke type, incoming landing $(x, y)$, current player $(x, y)$, opponent $(x, y)$), directly matching the mobile PWA interactive input capabilities (BOARD-02/03).
- **D-19 (Modular Package Architecture & CLI):** Build a modular Python package under `src/data/` (`roster.py`, `homography.py`, `cleaner.py`, `features.py`, `splitter.py`, `pipeline.py`) with Typer/Argparse CLI (`--raw-dir`, `--out-dir`, `--seed 42`) and automatic `manifest.json` generation (row counts, class distributions, SHA-256 hashes).
- **D-20 (Automated Pytest Quality Gate):** Implement an automated pytest test suite in `tests/test_data_pipeline.py` verifying coordinate boundary assertions, homography matrix invertibility ($\det(H) \neq 0$), zero unhandled nulls, 100% stroke/grid mapping coverage, and zero match leakage across splits.
</user_constraints>

<architectural_responsibility_map>
## Architectural Responsibility Map

The data ingestion and transformation pipeline decomposes into six isolated modules under `src/data/`, with clear separation of concerns:

| Requirement | Module | Primary Responsibility | Input Artifacts | Output Artifacts |
|:---|:---|:---|:---|:---|
| **DATA-01** | `src/data/cleaner.py` + `src/data/roster.py` | Filter tournament matches from `ShuttleSet` & `ShuttleSet22` containing at least one SEA player (INA, MAS, THA); deduplicate cross-corpus match directories. | Raw `match.csv`, `set/` trees | In-memory candidate match catalog ($\ge 40$ matches, $> 35,000$ raw rows) |
| **DATA-02** | `src/data/homography.py` | Invertible projective transform $p' = H p_{cam}$, conversion from CoachAI projected space to metric meters ($5.18\text{m} \times 13.40\text{m}$), 180° near-court canonical perspective rotation, and left-handed geometric mirroring. | `homography.csv` $3\times 3$ matrices, pixel $(x, y)$ | Physical metric $(x_m, y_m)$, normalized $(x_{norm}, y_{norm})$, discretized grid zone ($1..10$) |
| **DATA-03** | `src/data/cleaner.py` + `src/data/roster.py` | Enforce atomic rally-level drop logic on annotator `flaw`, unknown stroke (`未知球種`), and NaN coordinates; normalize Chinese stroke labels to 10 core + 18 detailed classes; standardize player roster entities. | Raw rally `set*.csv` | Clean rally DataFrames with 0 nulls in critical spatial/tactical fields |
| **DATA-04** | `src/data/features.py` | Construct single-exchange Markovian state ($K=1$ lag), game pressure differential ($\text{score}_{act} - \text{score}_{opp}$), game point flag, temporal discount win value ($R_t = \pm 1 \cdot \gamma^{(T-t)}$), and dual-player regional conditioning tags. | Clean rally DataFrames | Normalized tabular feature matrix (36 typed columns) |
| **DATA-05** | `src/data/splitter.py` + `src/data/pipeline.py` | Grouped match-level partition (70% Train, 15% Val, 15% Test) stratified across INA, MAS, THA nationalities; serialize `train.parquet`, `val.parquet`, `test.parquet`, `metadata.json`, and `manifest.json`. | Full feature DataFrame | `data/processed/*.parquet`, `metadata.json`, `manifest.json` |
| **EVAL-01 (Gate)** | `tests/test_data_pipeline.py` | Automated Pytest harness validating matrix invertibility, zero match leakage, coordinate bounds ($[-1.0, 6.18]\times[-1.0, 14.40]$), 100% roster coverage, and schema fidelity. | Processed Parquets & Metadata | Pytest test execution report (100% passing tests) |
</architectural_responsibility_map>

<research_summary>
## Research Summary

### Scope & Corpus Geometry
Investigation of the local CoachAI datasets revealed two distinct repository corpora in `external/CoachAI-Projects/`:
1. `ShuttleSet`: 44 matches (2018–2021), 104 sets, 3,685 rallies, 36,492 strokes.
2. `ShuttleSet22`: 60 matches (2021–2022), 58 populated tournament sets, expanded 2022 tour matches.

Cross-referencing the master player roster across both datasets identified **43 unique players**, containing **11 Southeast Asian athletes**:
- **Indonesia (`INA`)**: Anthony Sinisuka Ginting (R, M), Jonatan Christie (R, M), Chico Aura Dwi Wardoyo (R, M), Gregoria Mariska Tunjung (R, W).
- **Malaysia (`MAS`)**: Lee Zii Jia (R, M), Liew Daren (R, M).
- **Thailand (`THA`)**: Kunlavut Vitidsarn (R, M), Ratchanok Intanon (R, W), Busanan Ongbamrungphan (R, W), Pornpawee Chochuwong (R, W), Supanida Katethong (L, W).

Filtering for singles matches where either the winner or loser is an INA, MAS, or THA player yields:
- `ShuttleSet`: 18 matches, 1,477 rallies, 13,772 strokes.
- `ShuttleSet22`: 28 matches, 2,486 rallies, 25,249 strokes.
- Overlapping tournament videos: 4 matches (`Anthony_Sinisuka_Ginting_Lee_Zii_Jia_HSBC_BWF_WORLD_TOUR_FINALS_2020_QuarterFinals`, `Pusarla_V._Sindhu_Pornpawee_Chochuwong_...`, `Carolina_Marin_Pornpawee_Chochuwong_...`, `Anders_Antonsen_Viktor_Axelsen_...`).
- **Deduplicated SEA Corpus: 42 unique matches**, encompassing 3,963 raw rallies and 39,021 raw stroke rows.

### Data Cleaning Yield
Simulating the strict atomic rally-level cleaning filters (D-04, D-14, D-15):
- Dropped flaw rallies (`flaw.notna()`): 1,085 rallies.
- Dropped unknown ball types (`type == '未知球種'`): 5 rallies.
- Dropped NaN coordinates: 1 rally.
- Dropped single-shot rallies ($< 2$ strokes): 31 rallies.
- **Clean Retention Yield: 2,841 valid rallies (71.7%) and 28,759 valid stroke rows (73.7%)**.
This comfortably exceeds the DATA-01 requirement of $\ge 15,000$ valid stroke rows by nearly 100%.

### Mathematical Coordinate Mapping & Invariance
Homography matrices $H$ provided in `homography.csv` map camera pixel coordinates to CoachAI's planar coordinate space ($[0, 355] \times [0, 960]$).
Projecting the annotated court corners (`upleft`, `upright`, `downright`, `downleft`) across all matches proves that the outer boundary corresponds to:
- Width: $X \in [25.0, 325.0]$ (300 units $\to$ doubles width $6.10\text{m}$, isotropic scale factor $49.18\text{ units/m}$).
- Length: $Y \in [150.0, 810.0]$ (660 units $\to$ court length $13.40\text{m}$, isotropic scale factor $49.25\text{ units/m}$).
- Net line: $Y = 480.0$.
- Singles sidelines: Left $X = 47.62$, Right $X = 302.38$ (singles width $5.18\text{m}$).

By establishing the near-court baseline as $y = 0.0\text{m}$ and net as $y = 6.70\text{m}$, coordinates for players in the far court ($Y < 480.0$) undergo a 180° rotation ($x \to 5.18 - x, y \to 13.40 - y$). For left-handed active players (e.g. Kento Momota, Supanida Katethong), horizontal mirroring ($x \to 5.18 - x$) and grid column transpositions ($1 \leftrightarrow 3, 4 \leftrightarrow 6, 7 \leftrightarrow 9$) place every interaction into canonical forehand-vs-backhand space.
</research_summary>

<standard_stack>
## Standard Stack & Runtime Constraints

In strict accordance with `GEMINI.md`:
- **Hardware Architecture**: Apple Silicon M1 (ARM64, 8GB unified memory, MPS-enabled).
- **Python Environment**: Python 3.12 managed via `uv` at `/opt/homebrew/bin/uv`.
- **POSIX Discipline**: Direct execution in zsh subshells without relying on shell aliases.

### Core Libraries
| Library | Minimum Version | Purpose | Selection Rationale |
|:---|:---|:---|:---|
| **Python** | 3.12.4+ | Core language runtime | High performance on ARM64; native typing support. |
| **uv** | 0.11+ | Package & virtual environment manager | Millisecond venv creation and dependency resolution on macOS. |
| **pandas** | 2.2.0+ | Tabular manipulation & aggregation | Vectorized rally grouping and DataFrame transforms. |
| **numpy** | 1.26.4+ / 2.0+ | Projective math & linear algebra | Matrix multiplication ($p' = H p$), determinant checks, and spatial clipping. |
| **pyarrow** | 18.0.0+ | Columnar Parquet serialization | Compact, zero-copy read/write with strict dictionary encoding for categorical stroke labels. |
| **scikit-learn** | 1.5.0+ | Stratified dataset splitting | `GroupShuffleSplit` / custom stratified match clustering ensuring zero data leakage. |
| **pytest** | 8.2.0+ | Pipeline automated testing | Standard Python testing harness with parametric fixtures and assertion introspection. |
</standard_stack>

<architecture_patterns>
## Architecture Patterns

### Recommended Project Structure
```
/Users/baizid_alhamid/Downloads/GSE Project/
├── .planning/
│   ├── phases/
│   │   └── 02-regional-data-extraction-preprocessing-pipeline/
│   │       ├── 02-CONTEXT.md
│   │       ├── 02-RESEARCH.md
│   │       ├── 02-PLAN.md
│   │       └── 02-STATE.md
├── data/
│   └── processed/
│       ├── train.parquet
│       ├── val.parquet
│       ├── test.parquet
│       ├── metadata.json
│       └── manifest.json
├── src/
│   ├── __init__.py
│   └── data/
│       ├── __init__.py
│       ├── roster.py         # Curated 43-player registry, ISO codes, handedness
│       ├── homography.py     # Matrix math, metric projection, canonical 180° flip, mirroring
│       ├── cleaner.py        # Match ingestion, rally-level flaw/unknown dropping, taxonomy mapping
│       ├── features.py       # Lag K=1 state, score differential, temporal discount reward
│       ├── splitter.py       # Grouped match-level stratified 70/15/15 partitioner
│       └── pipeline.py       # Typer/argparse CLI pipeline orchestrator & manifest generator
└── tests/
    ├── __init__.py
    ├── test_data_pipeline.py # Automated Pytest quality gate (D-20)
    └── fixtures/             # Minimal mock match/rally CSVs for sub-second CI tests
```

### Pipeline Data Flow Diagram (DFD Level 1)
```mermaid
flowchart TD
    subgraph RawSources["External Raw CoachAI Datasets"]
        S1["ShuttleSet (44 matches)"]
        S2["ShuttleSet22 (58 matches)"]
        H1["homography.csv"]
    end

    subgraph CleanerModule["src/data/cleaner.py & roster.py"]
        MFilter["Filter SEA Matches (INA, MAS, THA)"]
        Dedupe["Deduplicate Overlapping Matches (42 unique)"]
        RDrop["Atomic Rally Cleaner\nDrop flaws, 未知球種, NaNs, len < 2"]
        TaxMap["Stroke Taxonomy Standardization\n18 variants -> 10 core + modifiers"]
    end

    subgraph ProjectionModule["src/data/homography.py"]
        HomoProj["Homography Projective Transform\np_proj = H * p_pixel / w"]
        MetricConv["Metric Meter Conversion (5.18m x 13.40m)"]
        CanonFlip["Canonical Active Perspective Flip (180 deg)\nPlayer always in near court [0, 6.70m]"]
        HandMirror["Handedness Mirroring (Momota/Katethong)\nFlip X (5.18 - x) & Swap Columns (1<->3, 4<->6, 7<->9)"]
        GridDiscr["CoachAI 3x3 Grid Discretization (Zones 1-9, 10=Out)"]
    end

    subgraph FeatureModule["src/data/features.py"]
        LagState["K=1 Markovian Lag State\n(incoming type, landing x/y, player x/y, opp x/y)"]
        Pressure["Match Pressure Context\n(acting_score, opp_score, diff, is_game_point)"]
        TempReward["Temporal Win Value (gamma=0.90, horizon=20)\nR_t = +/- 1 * gamma^(T-t)"]
        RegCond["Dual-Player Nationality Conditioning\n(player_iso, opponent_iso)"]
    end

    subgraph SplitterModule["src/data/splitter.py"]
        GroupSplit["Grouped Match-Level Split\n70% Train / 15% Val / 15% Test\nStratified by INA / MAS / THA"]
        LeakCheck["Assertion Check: Zero Match Leakage"]
    end

    subgraph Serializer["src/data/pipeline.py"]
        ParquetWriter["Serialize Parquet Files\n(train.parquet, val.parquet, test.parquet)"]
        MetaWriter["Serialize metadata.json\n(class maps, stats, roster)"]
        ManifestWriter["Serialize manifest.json\n(row counts, distributions, SHA-256)"]
    end

    S1 --> MFilter
    S2 --> MFilter
    MFilter --> Dedupe
    Dedupe --> RDrop
    RDrop --> TaxMap
    TaxMap --> HomoProj
    H1 --> HomoProj
    HomoProj --> MetricConv
    MetricConv --> CanonFlip
    CanonFlip --> HandMirror
    HandMirror --> GridDiscr
    GridDiscr --> LagState
    LagState --> Pressure
    Pressure --> TempReward
    TempReward --> RegCond
    RegCond --> GroupSplit
    GroupSplit --> LeakCheck
    LeakCheck --> ParquetWriter
    ParquetWriter --> MetaWriter
    MetaWriter --> ManifestWriter
```

### Coordinate Systems & Canonical Perspective

```
1. COACHAI PROJECTED SPACE:               2. CANONICAL PHYSICAL METRIC FRAME:
   (X in [0, 355], Y in [0, 960])             (x in [0, 5.18m], y in [0, 13.40m])

   X=25.0              X=325.0                x=0.0m                          x=5.18m
     +--------------------+ Y=150.0             +-------------------------------+ y=13.40m (Opponent Baseline)
     |   UP / FAR COURT   |                     |     Zone 7 | Zone 8 | Zone 9   | (Rear)
     |  (Top Baseline)    |                     |     [RL]   |  [RC]  |  [RR]   |
     |                    |                     +-------------------------------+ y=11.17m
     |       NET LINE     | Y=480.0             |     Zone 4 | Zone 5 | Zone 6   | (Midcourt)
     |                    |                     |     [ML]   |  [MC]  |  [MR]   |
     |  DOWN / NEAR COURT |                     +-------------------------------+ y=8.93m
     | (Bottom Baseline)  |                     |     Zone 1 | Zone 2 | Zone 3   | (Forecourt)
     +--------------------+ Y=810.0             |     [FL]   |  [FC]  |  [FR]   |
                                                ================================= y=6.70m  NET
                                                |                               |
                                                |    ACTIVE PLAYER NEAR COURT   |
                                                |     (Always y in [0, 6.70m])  |
                                                |                               |
                                                +-------------------------------+ y=0.00m (Acting Baseline)
```

### Anti-Patterns to Avoid
- **Row-Level Dropping**: Dropping individual rows containing flaws or NaNs causes broken rally sequences ($t \to t+2$) and destroys lag state $K=1$ continuity. **Correct approach**: Query all flawed rally IDs (`flaw_rallies = df[df['flaw'].notna()]['rally_id']`) and filter out the entire rally atomically (`df = df[~df['rally_id'].isin(flaw_rallies)]`).
- **Data Bleeding Split**: Randomly partitioning rows or rallies across train and test sets results in the model memorizing specific match dynamics and player fatigue states. **Correct approach**: Partition strictly at the `match_id` level using grouped stratified selection.
- **Serve Elimination**: Discarding shots with $t=1$ because they lack an incoming shot. **Correct approach**: Retain serves with `is_serve = True`, set incoming stroke to `'none'`, and allow tactical models to learn first-shot service selection.
- **Asymmetric Perspective Rotation**: Rotating player coordinates without rotating opponent or landing coordinates. **Correct approach**: Apply identical rigid 180° rotation to all spatial coordinates in the shot tuple $(p_{player}, p_{opponent}, p_{landing})$.
</architecture_patterns>

<dont_hand_roll>
## What NOT to Hand-Roll

| Component | Do NOT Hand-Roll | Use Standard Library / Established Tool | Why |
|:---|:---|:---|:---|
| **Parquet Serialization** | Custom binary packing or raw CSV | `pyarrow.parquet.write_table` with Snappy compression | Fast columnar reads, embedded schema typing, categorical dictionary encoding, 80% smaller disk size. |
| **Homography Inversion & Product** | Manual matrix multiplication loops | `numpy.dot` or `@` operator with vectorization | Sub-millisecond vectorized matrix batch projection; avoids floating point drift. |
| **String Literal Evaluation** | `eval()` | `ast.literal_eval` or json parsing | Safe parsing of matrix string `[[1.0, ...], ...]`; eliminates arbitrary code execution security risks. |
| **Cryptographic Hashing** | Custom file checksums | `hashlib.sha256()` | Industry-standard verification pinned to `manifest.json` for model & data supply chain integrity. |
| **Rally Sequence Grouping** | Iterative stateful row loops | `pandas.DataFrame.groupby('rally_id')` | 100x faster execution using Cython-backed grouping kernels. |
| **CLI Argument Parsing** | `sys.argv` slicing | `argparse` or `typer` | Automated `--help`, type validation, default injection, and exit code handling. |
</dont_hand_roll>

<common_pitfalls>
## Common Pitfalls & Edge Cases

### 1. Projective Homography Singularities & Horizon Artifacts
- **Pitfall**: When a camera lens has strong radial distortion or a player jumps high above the floor, multiplying by $H$ can produce division by near-zero $p'_{real}[2] \approx 0$ or extreme coordinate explosions ($X > 500\text{m}$).
- **Mitigation**: Verify $\det(H) \neq 0$. Compute $w = p'_{real}[2]$. If $|w| < 10^{-5}$, flag as projection failure. Enforce the 1.0-meter perimeter buffer (D-08), clamping valid coordinates to $[-1.0\text{m}, 6.18\text{m}] \times [-1.0\text{m}, 14.40\text{m}]$ and logging anomalies.

### 2. Player A / Player B Identity Swapping Across Sets
- **Pitfall**: In CoachAI raw CSVs, `player` is `'A'` or `'B'`, where `'A'` is the match winner and `'B'` is the match loser. In set 1, `'A'` might start on the near court, but in set 2 they swap sides. Assuming `'A'` is always downcourt causes 50% inverted coordinates.
- **Mitigation**: Do NOT determine perspective by player letter or set number. Check the actual projected $Y$ coordinate: if $Y_{proj} < 480.0$, the player is in the far court and requires 180° rotation; if $Y_{proj} \ge 480.0$, the player is in the near court.

### 3. Left-Handed Mirroring & Grid Column Swapping
- **Pitfall**: Mirroring $X$ coordinates ($x_{new} = 5.18 - x_{old}$) for left-handed players without updating the discrete landing zone target causes the continuous regression head and categorical classification head to contradict each other.
- **Mitigation**: Transpose discrete grid columns simultaneously:
  - Zone 1 (Front Left) $\leftrightarrow$ Zone 3 (Front Right)
  - Zone 4 (Mid Left) $\leftrightarrow$ Zone 6 (Mid Right)
  - Zone 7 (Rear Left) $\leftrightarrow$ Zone 9 (Rear Right)
  - Center columns (2, 5, 8) and Out (10) remain unchanged. Set `is_mirrored_handedness = True`.

### 4. Serve Lag State ($t=1$)
- **Pitfall**: At $t=1$, there is no prior stroke in the rally. Naively computing $t-1$ lag features produces `KeyError` or fills coordinates with 0.0m (which corresponds to the near-left court corner, confounding the model).
- **Mitigation**: For $t=1$, explicitly assign `incoming_type = "none"`, `is_serve = True`, `incoming_landing_x = NaN` (or masked sentinel), and downstream ML models embed "none" as a distinct categorical index.

### 5. Multi-Byte Chinese Character Encodings
- **Pitfall**: Ingesting files with mixed UTF-8 / GBK encodings or non-normalized unicode strings causes stroke name mismatches (e.g. `'放小球'` vs `'放小球 '`).
- **Mitigation**: Open all CSVs with explicit `encoding="utf-8"`, apply `.str.strip()` to all string columns, and assert that 100% of rows match the standardized stroke dictionary.
</common_pitfalls>

<code_examples>
## Canonical Code Examples

### 1. Homography Projection & Physical Metric Transformation
```python
# src/data/homography.py
from dataclasses import dataclass
import numpy as np

# Court physical geometry (meters)
COURT_WIDTH_M: float = 5.18
COURT_LENGTH_M: float = 13.40
NET_Y_M: float = 6.70

# CoachAI projected space reference constants
COACHAI_SINGLES_LEFT_X: float = 47.62
COACHAI_SINGLES_RIGHT_X: float = 302.38
COACHAI_NET_Y: float = 480.0
COACHAI_FAR_BASELINE_Y: float = 150.0
COACHAI_NEAR_BASELINE_Y: float = 810.0

SCALE_X: float = 6.10 / 300.0   # 0.02033 m / unit
SCALE_Y: float = 13.40 / 660.0  # 0.02030 m / unit

@dataclass(frozen=True)
class MetricPoint:
    x_m: float
    y_m: float
    x_norm: float
    y_norm: float

def project_pixel_to_coachai(x_px: float, y_px: float, H: np.ndarray) -> tuple[float, float]:
    """Transforms raw camera pixel coordinates to CoachAI projected court space."""
    p_cam = np.array([x_px, y_px, 1.0], dtype=np.float64)
    p_proj = H.dot(p_cam)
    if abs(p_proj[2]) < 1e-6:
        raise ValueError("Projective singularity encountered: w near zero.")
    return float(p_proj[0] / p_proj[2]), float(p_proj[1] / p_proj[2])

def coachai_to_canonical_metric(
    X: float, Y: float, is_far_court: bool, is_left_handed: bool = False
) -> MetricPoint:
    """
    Converts CoachAI projected coordinate to physical metric meters with:
    1. Active-player canonical near-court rotation (180 deg when is_far_court).
    2. Handedness mirroring for left-handed players (D-13).
    3. Boundary clamping with 1.0m run-off perimeter buffer (D-08).
    """
    if not is_far_court:
        # Near court player (hitting towards Y < 480)
        xm = (X - COACHAI_SINGLES_LEFT_X) * SCALE_X
        ym = (COACHAI_NEAR_BASELINE_Y - Y) * SCALE_Y
    else:
        # Far court player (hitting towards Y > 480) -> 180 deg rotation
        xm = (COACHAI_SINGLES_RIGHT_X - X) * SCALE_X
        ym = (Y - COACHAI_FAR_BASELINE_Y) * SCALE_Y

    # Handedness mirroring (D-13)
    if is_left_handed:
        xm = COURT_WIDTH_M - xm

    # Perimeter buffer clamping (D-08): [-1.0m, 6.18m] x [-1.0m, 14.40m]
    xm = float(np.clip(xm, -1.0, COURT_WIDTH_M + 1.0))
    ym = float(np.clip(ym, -1.0, COURT_LENGTH_M + 1.0))

    # Unit normalized coordinates [0.0, 1.0]
    x_norm = float(np.clip(xm / COURT_WIDTH_M, 0.0, 1.0))
    y_norm = float(np.clip(ym / COURT_LENGTH_M, 0.0, 1.0))

    return MetricPoint(x_m=xm, y_m=ym, x_norm=x_norm, y_norm=y_norm)
```

### 2. Discretized 9-Zone Grid & Handedness Transposition
```python
# src/data/homography.py

def discretize_landing_zone(xm: float, ym: float, is_left_handed: bool = False) -> int:
    """
    Discretizes metric landing coordinate on opponent's half into Zones 1-9 (or 10 for out).
    Opponent half-court: y in [6.70m, 13.40m], x in [0.0m, 5.18m].
    Zones:
      Forecourt: y in [6.70, 8.93)  -> 1 (Left), 2 (Center), 3 (Right)
      Midcourt:  y in [8.93, 11.17) -> 4 (Left), 5 (Center), 6 (Right)
      Rearcourt: y in [11.17, 13.4] -> 7 (Left), 8 (Center), 9 (Right)
      Out of bounds -> 10
    """
    # Check out-of-bounds
    if xm < 0.0 or xm > COURT_WIDTH_M or ym < NET_Y_M or ym > COURT_LENGTH_M:
        return 10

    # Determine depth row
    if ym < 8.933:
        row = 0  # Forecourt
    elif ym < 11.167:
        row = 1  # Midcourt
    else:
        row = 2  # Rearcourt

    # Determine horizontal column
    col_width = COURT_WIDTH_M / 3.0  # ~1.727 m
    if xm < col_width:
        col = 0  # Left
    elif xm < col_width * 2.0:
        col = 1  # Center
    else:
        col = 2  # Right

    # Mirror column for left-handed player (D-13)
    if is_left_handed:
        col = 2 - col

    zone_map = [
        [1, 2, 3],  # Forecourt: FL, FC, FR
        [4, 5, 6],  # Midcourt:  ML, MC, MR
        [7, 8, 9],  # Rearcourt: RL, RC, RR
    ]
    return zone_map[row][col]
```

### 3. Dual-Layer Taxonomy & Modifier Standardization
```python
# src/data/cleaner.py

# 18 Raw CoachAI variants -> 10 Core BWF Tactical Classes (D-09)
CHINESE_TO_CORE_TACTICAL = {
    '發短球': 'short service',
    '發長球': 'long service',
    '長球': 'clear',
    '殺球': 'smash',
    '點扣': 'smash',
    '切球': 'drop',
    '過度切球': 'drop',
    '放小球': 'net shot',
    '勾球': 'net shot',
    '挑球': 'lob',
    '推球': 'push/rush',
    '撲球': 'push/rush',
    '平球': 'drive',
    '小平球': 'drive',
    '後場抽平球': 'drive',
    '擋小球': 'defensive shot',
    '防守回挑': 'defensive shot',
    '防守回抽': 'defensive shot',
}

# 18 Raw CoachAI variants -> 18 English Fine-Grained Classes
CHINESE_TO_DETAILED = {
    '發短球': 'short service',
    '發長球': 'long service',
    '長球': 'clear',
    '殺球': 'smash',
    '點扣': 'wrist smash',
    '切球': 'drop',
    '過度切球': 'passive drop',
    '放小球': 'net shot',
    '勾球': 'cross-court net shot',
    '挑球': 'lob',
    '推球': 'push',
    '撲球': 'rush',
    '平球': 'drive',
    '小平球': 'driven flight',
    '後場抽平球': 'back-court drive',
    '擋小球': 'return net',
    '防守回挑': 'defensive return lob',
    '防守回抽': 'defensive return drive',
}

CORE_CLASS_TO_CODE = {name: idx for idx, name in enumerate([
    'smash', 'drop', 'clear', 'drive', 'net shot', 'lob',
    'push/rush', 'defensive shot', 'short service', 'long service'
])}
```

### 4. Temporal Discount Win Value Precalculation
```python
# src/data/features.py
import pandas as pd
import numpy as np

def compute_temporal_discount_rewards(
    rally_df: pd.DataFrame, gamma: float = 0.90, horizon_cap: int = 20
) -> pd.DataFrame:
    """
    Computes is_rally_winner, strokes_remaining, and temporal discounted reward (D-11, D-15).
    R_t = +/- 1 * gamma^(min(T-t, 20))
    win_prob_target = (R_t + 1) / 2  in [0.0, 1.0]
    """
    T = len(rally_df)
    getpoint_player = rally_df['getpoint_player'].iloc[0]
    
    rally_df = rally_df.copy()
    is_winner = (rally_df['player'] == getpoint_player).astype(int)
    strokes_remaining = [T - t for t in range(1, T + 1)]
    
    # Cap discount horizon to avoid vanishing gradients in marathon rallies (D-15)
    effective_remaining = [min(sr, horizon_cap) for sr in strokes_remaining]
    discount = [gamma ** er for er in effective_remaining]
    
    # +1 for winning sequence, -1 for losing sequence
    sign = np.where(is_winner == 1, 1.0, -1.0)
    discounted_reward = sign * discount
    win_prob_target = (discounted_reward + 1.0) / 2.0
    
    rally_df['is_rally_winner'] = is_winner
    rally_df['strokes_remaining'] = strokes_remaining
    rally_df['discounted_reward'] = discounted_reward
    rally_df['win_prob_target'] = win_prob_target
    return rally_df
```

### 5. Grouped Match-Level Stratified Splitter
```python
# src/data/splitter.py
from collections import defaultdict
import numpy as np
import pandas as pd

def split_matches_grouped_stratified(
    match_metadata: pd.DataFrame,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
) -> tuple[list[str], list[str], list[str]]:
    """
    Partitions match IDs into 70/15/15 splits grouped strictly by match_id (D-16),
    stratifying by player nationality (INA, MAS, THA) to prevent regional bias.
    """
    rng = np.random.default_rng(seed)
    
    # Bucket matches by primary regional category
    strata = defaultdict(list)
    for _, row in match_metadata.iterrows():
        mid = row['match_id']
        nat = row['regional_stratum']  # e.g., 'INA', 'MAS', 'THA'
        strata[nat].append(mid)
        
    train_ids, val_ids, test_ids = [], [], []
    for nat, mids in strata.items():
        shuffled = rng.permutation(mids).tolist()
        n = len(shuffled)
        n_val = max(1, int(round(n * val_ratio)))
        n_test = max(1, int(round(n * test_ratio)))
        n_train = n - n_val - n_test
        
        train_ids.extend(shuffled[:n_train])
        val_ids.extend(shuffled[n_train:n_train + n_val])
        test_ids.extend(shuffled[n_train + n_val:])
        
    # Verify zero leakage across splits
    assert len(set(train_ids) & set(val_ids)) == 0, "Train-Val match leakage detected!"
    assert len(set(train_ids) & set(test_ids)) == 0, "Train-Test match leakage detected!"
    assert len(set(val_ids) & set(test_ids)) == 0, "Val-Test match leakage detected!"
    
    return train_ids, val_ids, test_ids
```
</code_examples>

<sota_updates>
## State of the Art (SOTA) Updates

1. **Parquet Schema Optimization**:
   - Storing string stroke labels as dictionary-encoded Arrow strings reduces file footprint by 75% compared to raw CSV while speeding up PyTorch tensor loading (`torch.from_numpy` on memory-mapped Parquet buffers).
2. **Tabular Perspective Normalization in Racquet Sports**:
   - Modern computer vision and analytics in professional tennis and badminton (BWF / IBM SlamTracker) adopt rotational perspective normalization: rotating each frame so the server or stroke striker is always oriented at court baseline $y=0$. This doubles spatial sample density and eliminates spurious spatial biases between top and bottom camera views.
3. **Temporal Advantage Valuation**:
   - Rather than treating rally outcome as a binary win/loss label for all intermediate strokes (which incorrectly penalizes brilliant setup shots in a lost rally), temporal discounting $R_t = \gamma^{(T-t)} R_T$ models the decaying credit assignment of tactical decisions, directly mirroring Q-value formulations in sports reinforcement learning.
</sota_updates>

## Validation Architecture

### Test Framework
- **Harness**: `pytest` (v8.2+) with `pytest-mock` and in-memory synthetic fixture generation.
- **Coverage**: Coordinate projections, matrix inversion, rally-level cleaning, lag state construction, temporal discounts, and stratified match splitting.

### Quick Command (Fast Unit Assertions, < 5s)
```bash
/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -m "not slow" -q
```

### Full Command (Complete Pipeline & Integration Gate, < 30s)
```bash
/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -v
```

### Per-Task Verification Matrix

| Task ID | Component Under Test | Verification Method | Command | Acceptance Threshold |
|:---|:---|:---|:---|:---|
| **TASK-01** | `src/data/roster.py` | Pytest Unit Test | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_roster` | 100% of 43 players mapped; unmapped string raises `UnmappedPlayerError`. |
| **TASK-02** | `src/data/homography.py` | Mathematical Analysis & Pytest | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_homography` | All 102 homography matrices $\det(H) \neq 0$; reprojection error $< 0.15\text{m}$; perimeter clipping within $[-1.0, 6.18]\times[-1.0, 14.40]$. |
| **TASK-03** | `src/data/cleaner.py` | Data Integrity Pytest | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_cleaner` | 0 rows with flaw; 0 rows with `未知球種`; 0 rows with NaN coordinates; valid row yield $\ge 15,000$ (actual $> 25,000$). |
| **TASK-04** | `src/data/features.py` | Vector Construction Pytest | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_features` | Markovian lag $K=1$ continuity; serve annotated with `is_serve=True`; discount $R_t \in [-1.0, 1.0]$. |
| **TASK-05** | `src/data/splitter.py` | Grouped Leakage Pytest | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_splitter` | Zero match ID overlap between train, val, and test; INA, MAS, and THA present in all 3 splits. |
| **TASK-06** | `src/data/pipeline.py` | End-to-End CLI & Parquet Output | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_e2e_pipeline` | `train.parquet`, `val.parquet`, `test.parquet` readable; `manifest.json` matches SHA-256 hashes; `metadata.json` valid JSON. |

### Wave 0 Requirements (Pre-Implementation Setup)
Before executing implementation tasks:
1. Virtual environment `.venv` created via `/opt/homebrew/bin/uv venv -p /opt/homebrew/bin/python3.12 .venv`.
2. Core dependencies installed into venv: `pyarrow`, `pandas`, `numpy`, `scikit-learn`, `pytest`.
3. Minimal mock match fixtures generated under `tests/fixtures/mock_match/` enabling instant, isolated testing without waiting on full 40,000-stroke disk reads.
4. Output directory `data/processed/` initialized and added to `.gitignore` (ignoring `.parquet` artifacts while preserving `.gitkeep`).

<open_questions>
## Open Questions & Discretionary Resolutions

1. **Resolution of Overlapping Matches Across ShuttleSet and ShuttleSet22**:
   - *Observation*: 4 matches exist in both `ShuttleSet` and `ShuttleSet22`.
   - *Resolution*: Prefer the `ShuttleSet22` annotation tree (which contains standardized annotations vetted for the IJCAI-23 challenge). Deduplicate by video folder name so no rally is ingested twice.
2. **Handling of Out-of-Bounds Landing Points in 9-Zone Discretization**:
   - *Observation*: Out-of-bounds shots ($x < 0, x > 5.18, y < 6.7, y > 13.4$) cannot fall into Zones 1–9.
   - *Resolution*: Designated as Class 10 ("Out-of-bounds"), exactly mirroring CoachAI ground truth and providing the tactical model with an explicit error outcome class.
</open_questions>

<sources>
## Canonical Sources & References

1. **ShuttleSet Paper**: Wang et al., *"ShuttleSet: A Human-Annotated Stroke-Level Singles Dataset for Badminton Tactical Analysis"*, KDD 2023. arXiv:2306.04948.
2. **ShuttleSet22 Paper**: Wang, Du, Peng, *"ShuttleSet22: Benchmarking Stroke Forecasting with Stroke-Level Badminton Dataset"*, IJCAI-23 IT4PSS. arXiv:2306.15664.
3. **BLSR Representation**: ACM TOMM 2022. Badminton Language Stroke Representation.
4. **BWF Court Specification**: Badminton World Federation Handbook II, Laws of Badminton, Section 1: Court and Court Equipment (Singles dimensions: $13.40\text{m} \times 5.18\text{m}$, Net height: $1.55\text{m}$ at posts, $1.524\text{m}$ at center).
5. **Project Specifications**:
   - `.planning/phases/02-regional-data-extraction-preprocessing-pipeline/02-CONTEXT.md`
   - `.planning/specs/SRS.md` (Sections 3.2.1, 4.2, 6.0 DATA-01..DATA-05)
   - `.planning/specs/DIAGRAMS.md` (DFD Level 0 & 1, Component Model)
</sources>

<metadata>
## Metadata
- **Phase**: 02 (Regional Data Extraction & Preprocessing Pipeline)
- **Author**: gsd-phase-researcher
- **Date**: 2026-11-12
- **Target Deliverables**: `src/data/`, `data/processed/`, `tests/test_data_pipeline.py`
- **Status**: Research Complete & Ready for Planning
</metadata>
