"""Strict atomic rally data cleaning and stroke taxonomy standardization.

Enforces zero-tolerance atomic rally drop rules on annotator flaws, unknown ball types
('未知球種'), missing coordinates, and single-shot rallies (length < 2), standardizing
18 CoachAI stroke variants into 10 core BWF tactical classes and biomechanical modifiers.
"""

from typing import Optional, Union
import numpy as np
import pandas as pd

from src.data.homography import project_stroke_coordinates, verify_homography_matrix
from src.data.roster import PlayerProfile, lookup_player


# 18 Raw CoachAI variants -> 10 Core BWF Tactical Classes (D-09)
CHINESE_TO_CORE_TACTICAL: dict[str, str] = {
    "發短球": "short service",
    "發小球": "short service",
    "發長球": "long service",
    "長球": "clear",
    "殺球": "smash",
    "點扣": "smash",
    "切球": "drop",
    "過度切球": "drop",
    "過渡切球": "drop",
    "放小球": "net shot",
    "勾球": "net shot",
    "挑球": "lob",
    "推球": "push/rush",
    "撲球": "push/rush",
    "平球": "drive",
    "小平球": "drive",
    "後場抽平球": "drive",
    "擋小球": "defensive shot",
    "防守回挑": "defensive shot",
    "防守回抽": "defensive shot",
}

# 18 Raw CoachAI variants -> 18 English Fine-Grained Classes
CHINESE_TO_DETAILED: dict[str, str] = {
    "發短球": "short service",
    "發小球": "short service",
    "發長球": "long service",
    "長球": "clear",
    "殺球": "smash",
    "點扣": "wrist smash",
    "切球": "drop",
    "過度切球": "passive drop",
    "過渡切球": "passive drop",
    "放小球": "net shot",
    "勾球": "cross-court net shot",
    "挑球": "lob",
    "推球": "push",
    "撲球": "rush",
    "平球": "drive",
    "小平球": "driven flight",
    "後場抽平球": "back-court drive",
    "擋小球": "return net",
    "防守回挑": "defensive return lob",
    "防守回抽": "defensive return drive",
}

# Ordered list of the 10 core BWF tactical classes
CORE_CLASSES: list[str] = [
    "smash",
    "drop",
    "clear",
    "drive",
    "net shot",
    "lob",
    "push/rush",
    "defensive shot",
    "short service",
    "long service",
]

CORE_CLASS_TO_CODE: dict[str, int] = {
    cls_name: idx for idx, cls_name in enumerate(CORE_CLASSES)
}


def clean_match_rallies(
    raw_match_df: pd.DataFrame,
    H: np.ndarray,
    winner_profile: Optional[PlayerProfile] = None,
    loser_profile: Optional[PlayerProfile] = None,
) -> pd.DataFrame:
    """Performs strict atomic rally data cleaning and coordinate transformation for a match.

    Enforces:
    1. Atomic rally drop on annotator flaw (flaw.notna()) (D-04).
    2. Atomic rally drop on unknown stroke type ('未知球種') (D-04).
    3. Atomic rally drop on missing/NaN spatial coordinates (D-14).
    4. Atomic rally drop on rallies with length < 2 (D-15).
    5. Standardizes stroke taxonomy into 10 BWF tactical classes and modifiers (D-09, D-10).
    6. Projects camera coordinates to canonical metric court meters with handedness mirroring (DATA-02).

    Args:
        raw_match_df: Consolidated raw rally DataFrame loaded from set CSVs.
        H: 3x3 homography projection matrix.
        winner_profile: Optional cached PlayerProfile for match winner.
        loser_profile: Optional cached PlayerProfile for match loser.

    Returns:
        Cleaned, transformed DataFrame with zero nulls in spatial and tactical columns.
    """
    if raw_match_df.empty:
        return pd.DataFrame()

    verify_homography_matrix(H)
    df = raw_match_df.copy()

    # Ensure match_id and set_number are present
    if "match_id" not in df.columns:
        df["match_id"] = "match_0"
    if "set_number" not in df.columns:
        df["set_number"] = 1

    # Unique identifier per rally across all sets
    df["rally_id"] = (
        df["match_id"].astype(str)
        + "_set"
        + df["set_number"].astype(str)
        + "_r"
        + df["rally"].astype(str)
    )

    # --------------------------------------------------------------------------
    # Filter 1: Atomic Flaw Drop (D-04)
    # --------------------------------------------------------------------------
    if "flaw" in df.columns:
        flaw_series = df["flaw"].astype(str).str.strip().str.lower()
        is_flawed = df["flaw"].notna() & ~flaw_series.isin(["", "nan", "none", "0", "0.0"])
        flaw_rallies = set(df.loc[is_flawed, "rally_id"])
        if flaw_rallies:
            df = df[~df["rally_id"].isin(flaw_rallies)].copy()

    if df.empty:
        return pd.DataFrame()

    # --------------------------------------------------------------------------
    # Filter 2: Atomic Unknown Stroke Drop (D-04)
    # --------------------------------------------------------------------------
    if "type" in df.columns:
        type_str = df["type"].astype(str).str.strip()
        is_unknown_type = (
            df["type"].isna()
            | type_str.isin(["", "未知球種", "nan", "NaN", "None"])
            | ~type_str.isin(CHINESE_TO_CORE_TACTICAL)
        )
        unknown_rallies = set(df.loc[is_unknown_type, "rally_id"])
        if unknown_rallies:
            df = df[~df["rally_id"].isin(unknown_rallies)].copy()

    if df.empty:
        return pd.DataFrame()

    # --------------------------------------------------------------------------
    # Filter 3: Atomic Missing Spatial Coordinates Drop (D-14)
    # --------------------------------------------------------------------------
    coord_cols = [
        "player_location_x",
        "player_location_y",
        "opponent_location_x",
        "opponent_location_y",
        "landing_x",
        "landing_y",
    ]
    missing_coords_mask = df[coord_cols].isna().any(axis=1)
    null_coord_rallies = set(df.loc[missing_coords_mask, "rally_id"])
    if null_coord_rallies:
        df = df[~df["rally_id"].isin(null_coord_rallies)].copy()

    if df.empty:
        return pd.DataFrame()

    # --------------------------------------------------------------------------
    # Filter 4: Atomic Short Rally Drop (length < 2) (D-15)
    # --------------------------------------------------------------------------
    rally_lengths = df.groupby("rally_id")["ball_round"].transform("count")
    df = df[rally_lengths >= 2].copy()

    if df.empty:
        return pd.DataFrame()

    # --------------------------------------------------------------------------
    # Stroke Taxonomy & Biomechanical Modifiers (D-09, D-10)
    # --------------------------------------------------------------------------
    type_clean = df["type"].astype(str).str.strip()
    df["core_type"] = type_clean.map(CHINESE_TO_CORE_TACTICAL)
    df["detailed_type"] = type_clean.map(CHINESE_TO_DETAILED)
    df["core_type_code"] = df["core_type"].map(CORE_CLASS_TO_CODE).astype(int)

    # Modifiers
    if "backhand" in df.columns:
        df["is_backhand"] = (pd.to_numeric(df["backhand"], errors="coerce").fillna(0) == 1.0).astype(int)
    else:
        df["is_backhand"] = 0

    if "aroundhead" in df.columns:
        df["is_aroundhead"] = (pd.to_numeric(df["aroundhead"], errors="coerce").fillna(0) == 1.0).astype(int)
    else:
        df["is_aroundhead"] = 0

    if "hit_height" in df.columns:
        # Default 1.0 (overhead) if null
        df["hit_height"] = pd.to_numeric(df["hit_height"], errors="coerce").fillna(1.0).astype(int)
    else:
        df["hit_height"] = 1

    # Set-piece / service flags (D-04)
    df["ball_round"] = pd.to_numeric(df["ball_round"], errors="coerce").fillna(1).astype(int)
    df["is_serve"] = (df["ball_round"] == 1).astype(int)

    # --------------------------------------------------------------------------
    # Coordinate Projection & Handedness Mirroring (DATA-02, D-05, D-06, D-07, D-13)
    # --------------------------------------------------------------------------
    player_profiles: dict[str, PlayerProfile] = {}
    if winner_profile:
        player_profiles[winner_profile.canonical_name] = winner_profile
    if loser_profile:
        player_profiles[loser_profile.canonical_name] = loser_profile

    def get_handedness(player_name: str) -> bool:
        if player_name not in player_profiles:
            try:
                player_profiles[player_name] = lookup_player(player_name)
            except Exception:
                return False
        return player_profiles[player_name].dominant_hand == "L"

    # Project coordinates row by row
    proj_results = []
    for _, row in df.iterrows():
        pname = str(row["player"])
        is_lh = get_handedness(pname)
        proj = project_stroke_coordinates(row, H, is_left_handed=is_lh)
        proj_results.append(proj)

    df_proj = pd.DataFrame(proj_results, index=df.index)

    # Combine projection results with cleaned DataFrame
    df = pd.concat([df, df_proj], axis=1)

    # Reset index and return
    return df.reset_index(drop=True)
