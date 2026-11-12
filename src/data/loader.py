"""Regional extraction and ingestion loader for badminton tournament datasets.

Extracts Southeast Asian matches (INA, MAS, THA) from ShuttleSet and ShuttleSet22,
enforcing ASVS Level 1 path sanitization, safe AST homography parsing, and match deduplication.
"""

import ast
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Union
import numpy as np
import pandas as pd

from src.data.roster import is_sea_player, lookup_player


def sanitize_path(base_dir: Union[Path, str], target_path: Union[Path, str]) -> Path:
    """ASVS Level 1 path sanitization preventing directory traversal.

    Args:
        base_dir: Permitted root directory.
        target_path: Path relative to base_dir or absolute target.

    Returns:
        Sanitized and canonicalized Path.

    Raises:
        ValueError: If target_path resolves outside base_dir boundaries.
    """
    resolved_base = Path(base_dir).resolve()
    resolved_target = (resolved_base / target_path).resolve()
    if not resolved_target.is_relative_to(resolved_base):
        raise ValueError(f"Path traversal detected: {target_path} is outside {base_dir}")
    return resolved_target


@dataclass
class MatchMetadata:
    """Standardized metadata container for a tournament match."""
    match_id: str
    source_corpus: str  # 'ShuttleSet' or 'ShuttleSet22'
    video_folder: str
    video_rel_path: str  # Path relative to base_raw_dir
    tournament: str
    round: str
    year: int
    winner_name: str
    loser_name: str
    winner_iso: str
    loser_iso: str
    is_sea_match: bool
    regional_stratum: str  # 'INA', 'MAS', 'THA', or 'OTHER'
    homography_matrix: np.ndarray  # 3x3 projection matrix


def parse_homography_matrix(matrix_raw: Union[str, list]) -> np.ndarray:
    """Safely parses a 3x3 homography projection matrix string using ast.literal_eval.

    Never executes raw eval() to prevent arbitrary code injection vulnerabilities (T-02-03).
    """
    if isinstance(matrix_raw, str):
        parsed = ast.literal_eval(matrix_raw.strip())
    elif isinstance(matrix_raw, (list, tuple)):
        parsed = matrix_raw
    else:
        raise TypeError(f"Unsupported homography matrix representation: {type(matrix_raw)}")

    arr = np.array(parsed, dtype=np.float64)
    if arr.shape != (3, 3):
        raise ValueError(f"Homography matrix must be 3x3, got shape {arr.shape}")
    return arr


def load_match_catalog(
    base_raw_dir: Union[Path, str], only_sea: bool = True
) -> list[MatchMetadata]:
    """Scans and extracts match metadata from raw dataset directories.

    Scans ShuttleSet and ShuttleSet22 (or a single mock fixture directory),
    deduplicating overlapping matches with preference for ShuttleSet22.

    Args:
        base_raw_dir: Root dataset directory (e.g. 'external/CoachAI-Projects' or mock dir).
        only_sea: If True, filters for matches featuring at least one INA, MAS, or THA player.

    Returns:
        List of MatchMetadata records.
    """
    base_path = Path(base_raw_dir).resolve()

    # Determine corpus scan targets
    corpora_targets: list[tuple[str, Path, str]] = []

    # Check for direct mock match directory
    if (base_path / "match.csv").exists():
        corpora_targets.append(("MockCorpus", base_path, ""))
    elif (base_path / "set" / "match.csv").exists():
        corpora_targets.append(("MockCorpus", base_path / "set", "set"))
    else:
        # Standard repository structure in external/CoachAI-Projects/
        shuttleset_path = base_path / "ShuttleSet" / "set"
        if shuttleset_path.exists() and (shuttleset_path / "match.csv").exists():
            corpora_targets.append(("ShuttleSet", shuttleset_path, "ShuttleSet/set"))

        shuttleset22_path = base_path / "CoachAI-Challenge-IJCAI2023" / "ShuttleSet22" / "set"
        if shuttleset22_path.exists() and (shuttleset22_path / "match.csv").exists():
            corpora_targets.append(("ShuttleSet22", shuttleset22_path, "CoachAI-Challenge-IJCAI2023/ShuttleSet22/set"))

    if not corpora_targets:
        raise FileNotFoundError(f"No match.csv found under {base_raw_dir}")

    # Process matches: map video -> MatchMetadata
    # To prefer ShuttleSet22, process ShuttleSet first, then overwrite with ShuttleSet22
    corpora_targets.sort(key=lambda x: 1 if x[0] == "ShuttleSet22" else 0)

    matches_by_video: dict[str, MatchMetadata] = {}

    for corpus_name, corpus_dir, rel_prefix in corpora_targets:
        match_csv = sanitize_path(base_path, corpus_dir / "match.csv")
        homo_csv = sanitize_path(base_path, corpus_dir / "homography.csv")

        df_match = pd.read_csv(match_csv)
        df_homo = pd.read_csv(homo_csv)

        # Build video -> homography lookup
        homo_map: dict[str, np.ndarray] = {}
        for _, h_row in df_homo.iterrows():
            vid = str(h_row["video"]).strip()
            homo_map[vid] = parse_homography_matrix(h_row["homography_matrix"])

        for _, m_row in df_match.iterrows():
            video_folder = str(m_row["video"]).strip()
            winner_raw = str(m_row["winner"]).strip()
            loser_raw = str(m_row["loser"]).strip()

            winner_prof = lookup_player(winner_raw)
            loser_prof = lookup_player(loser_raw)

            winner_is_sea = is_sea_player(winner_prof)
            loser_is_sea = is_sea_player(loser_prof)
            is_sea = winner_is_sea or loser_is_sea

            if only_sea and not is_sea:
                continue

            # Determine regional stratum for balanced splitting
            if winner_is_sea:
                regional_stratum = winner_prof.country_code
            elif loser_is_sea:
                regional_stratum = loser_prof.country_code
            else:
                regional_stratum = "OTHER"

            matrix = homo_map.get(video_folder)
            if matrix is None:
                # Fallback to identity if homography matrix row missing
                matrix = np.eye(3, dtype=np.float64)

            rel_video_path = f"{rel_prefix}/{video_folder}" if rel_prefix else video_folder
            match_id = f"{corpus_name}_{video_folder}"

            metadata = MatchMetadata(
                match_id=match_id,
                source_corpus=corpus_name,
                video_folder=video_folder,
                video_rel_path=rel_video_path,
                tournament=str(m_row.get("tournament", "Unknown")),
                round=str(m_row.get("round", "Unknown")),
                year=int(m_row.get("year", 2020)),
                winner_name=winner_prof.canonical_name,
                loser_name=loser_prof.canonical_name,
                winner_iso=winner_prof.country_code,
                loser_iso=loser_prof.country_code,
                is_sea_match=is_sea,
                regional_stratum=regional_stratum,
                homography_matrix=matrix,
            )

            matches_by_video[video_folder] = metadata

    return list(matches_by_video.values())


def load_match_raw_rallies(
    match_meta: MatchMetadata, base_raw_dir: Union[Path, str]
) -> pd.DataFrame:
    """Loads all set rally CSVs for a single match, attaching metadata and player identities.

    Args:
        match_meta: MatchMetadata object for the target match.
        base_raw_dir: Root dataset directory.

    Returns:
        Consolidated raw rally DataFrame with 'A' and 'B' replaced by canonical names.
    """
    base_path = Path(base_raw_dir).resolve()
    video_dir = sanitize_path(base_path, match_meta.video_rel_path)

    if not video_dir.exists() or not video_dir.is_dir():
        # Fallback search if rel path differs
        candidates = list(base_path.glob(f"**/{match_meta.video_folder}"))
        if candidates and candidates[0].is_dir():
            video_dir = candidates[0]
        else:
            raise FileNotFoundError(f"Match directory not found: {video_dir}")

    # Discover and sort set files (set1.csv, set2.csv, set3.csv)
    set_files = sorted(
        video_dir.glob("set*.csv"),
        key=lambda p: int("".join(filter(str.isdigit, p.stem)) or "0"),
    )

    if not set_files:
        raise FileNotFoundError(f"No set*.csv files found in {video_dir}")

    dfs = []
    for set_path in set_files:
        set_num_digits = "".join(filter(str.isdigit, set_path.stem))
        set_num = int(set_num_digits) if set_num_digits else 1

        df_set = pd.read_csv(set_path)
        if df_set.empty:
            continue

        # Standardize string fields
        for col in ["player", "type", "flaw", "getpoint_player"]:
            if col in df_set.columns and df_set[col].dtype == object:
                df_set[col] = df_set[col].astype(str).str.strip()

        # Replace player 'A' and 'B' with canonical names
        df_set["player"] = df_set["player"].replace({
            "A": match_meta.winner_name,
            "B": match_meta.loser_name,
        })

        if "getpoint_player" in df_set.columns:
            df_set["getpoint_player"] = df_set["getpoint_player"].replace({
                "A": match_meta.winner_name,
                "B": match_meta.loser_name,
            })

        # Attach metadata attributes
        df_set["match_id"] = match_meta.match_id
        df_set["set_number"] = set_num
        df_set["source_corpus"] = match_meta.source_corpus
        df_set["winner_name"] = match_meta.winner_name
        df_set["loser_name"] = match_meta.loser_name
        df_set["winner_iso"] = match_meta.winner_iso
        df_set["loser_iso"] = match_meta.loser_iso

        dfs.append(df_set)

    if not dfs:
        return pd.DataFrame()

    return pd.concat(dfs, ignore_index=True)
