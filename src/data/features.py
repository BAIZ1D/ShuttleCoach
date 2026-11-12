"""Markovian lag state, match pressure, and temporal win value feature engineering.

Constructs single-exchange Markovian state (K=1 lag), game pressure score context,
temporal discounted win reward (gamma=0.90, horizon_cap=20), and dual-player regional
conditioning tags (INA, MAS, THA, OTHER) for downstream tactical machine learning.
"""

from typing import Union
import numpy as np
import pandas as pd

from src.data.roster import lookup_player


def engineer_rally_features(
    rally_df: pd.DataFrame, gamma: float = 0.90, horizon_cap: int = 20
) -> pd.DataFrame:
    """Computes Markovian lag features, pressure context, and temporal win values for one rally.

    Args:
        rally_df: DataFrame containing all strokes of a single valid rally (length >= 2).
        gamma: Temporal discount factor (default: 0.90).
        horizon_cap: Maximum stroke horizon for temporal discounting (default: 20).

    Returns:
        DataFrame enriched with lag state, pressure metrics, regional tags, and target labels.
    """
    T = len(rally_df)
    if T < 2:
        return pd.DataFrame()

    df = rally_df.copy().reset_index(drop=True)

    # --------------------------------------------------------------------------
    # 1. Markovian Lag State (K=1, D-18)
    # --------------------------------------------------------------------------
    # For t=1 (serve), there is no incoming stroke
    df["incoming_core_type"] = df["core_type"].shift(1).fillna("none")
    df["incoming_core_type_code"] = (
        pd.to_numeric(df["core_type_code"].shift(1), errors="coerce").fillna(-1).astype(int)
    )
    df["incoming_detailed_type"] = df["detailed_type"].shift(1).fillna("none")

    df["incoming_landing_x_m"] = df["landing_x_m"].shift(1)
    df["incoming_landing_y_m"] = df["landing_y_m"].shift(1)
    df["incoming_landing_x_norm"] = df["landing_x_norm"].shift(1)
    df["incoming_landing_y_norm"] = df["landing_y_norm"].shift(1)
    df["incoming_landing_zone"] = (
        pd.to_numeric(df["landing_zone"].shift(1), errors="coerce").fillna(0).astype(int)
    )

    df["is_serve"] = (df["ball_round"] == 1).astype(int)

    # --------------------------------------------------------------------------
    # 2. Match Pressure & Score Context (D-12)
    # --------------------------------------------------------------------------
    winner_name = df["winner_name"].iloc[0] if "winner_name" in df.columns else ""

    if "roundscore_A" in df.columns:
        roundscore_A = pd.to_numeric(df["roundscore_A"], errors="coerce").fillna(0).astype(int)
    else:
        roundscore_A = pd.Series(0, index=df.index, dtype=int)

    if "roundscore_B" in df.columns:
        roundscore_B = pd.to_numeric(df["roundscore_B"], errors="coerce").fillna(0).astype(int)
    else:
        roundscore_B = pd.Series(0, index=df.index, dtype=int)

    # acting_score belongs to current acting player; opponent_score to other player
    is_player_A = df["player"] == winner_name
    acting_score = np.where(is_player_A, roundscore_A, roundscore_B)
    opponent_score = np.where(is_player_A, roundscore_B, roundscore_A)

    df["acting_score"] = acting_score
    df["opponent_score"] = opponent_score
    df["score_differential"] = acting_score - opponent_score
    df["is_game_point"] = ((acting_score >= 20) | (opponent_score >= 20)).astype(int)
    df["clutch_score"] = (
        df["is_game_point"] * (1.0 / (1.0 + np.abs(df["score_differential"])))
    ).astype(float)

    # --------------------------------------------------------------------------
    # 3. Temporal Discounted Win Reward (D-11, D-15)
    # --------------------------------------------------------------------------
    # Resolve rally winner from getpoint_player (annotated on final stroke)
    if "getpoint_player" in df.columns:
        valid_winners = df["getpoint_player"].dropna()
        valid_winners = valid_winners[valid_winners.astype(str).str.strip().isin(df["player"].unique())]
    else:
        valid_winners = pd.Series(dtype=object)

    if not valid_winners.empty:
        rally_winner = valid_winners.iloc[-1]
    else:
        # Fallback to last player who hit the shuttle
        rally_winner = df["player"].iloc[-1]

    is_winner = (df["player"] == rally_winner).astype(int)
    strokes_remaining = np.array([T - t for t in range(1, T + 1)], dtype=int)
    effective_remaining = np.minimum(strokes_remaining, horizon_cap)
    discount = np.power(gamma, effective_remaining)

    # +1 for winning player's strokes, -1 for losing player's strokes
    sign = np.where(is_winner == 1, 1.0, -1.0)
    discounted_reward = sign * discount
    win_prob_target = (discounted_reward + 1.0) / 2.0  # Normalized to [0.0, 1.0]

    df["is_rally_winner"] = is_winner
    df["strokes_remaining"] = strokes_remaining
    df["discounted_reward"] = discounted_reward
    df["target_win_prob"] = win_prob_target

    # --------------------------------------------------------------------------
    # 4. Dual-Player Regional Conditioning Tags (D-02)
    # --------------------------------------------------------------------------
    def get_regional_iso(pname: str) -> str:
        try:
            prof = lookup_player(pname)
            if prof.country_code in {"INA", "MAS", "THA"}:
                return prof.country_code
            return "OTHER"
        except Exception:
            return "OTHER"

    # Identify opponent player name for each stroke
    players_in_rally = list(df["player"].unique())
    if len(players_in_rally) >= 2:
        opp_map = {
            players_in_rally[0]: players_in_rally[1],
            players_in_rally[1]: players_in_rally[0],
        }
        df["opponent_name"] = df["player"].map(opp_map).fillna("Unknown")
    else:
        df["opponent_name"] = "Unknown"

    df["player_iso"] = df["player"].map(get_regional_iso)
    df["opponent_iso"] = df["opponent_name"].map(get_regional_iso)

    # --------------------------------------------------------------------------
    # 5. Standardized Ground Truth Target Columns
    # --------------------------------------------------------------------------
    df["target_core_type"] = df["core_type_code"].astype(int)
    df["target_core_type_name"] = df["core_type"]
    df["target_landing_zone"] = df["landing_zone"].astype(int)
    df["target_landing_x_m"] = df["landing_x_m"].astype(float)
    df["target_landing_y_m"] = df["landing_y_m"].astype(float)
    df["target_landing_x_norm"] = df["landing_x_norm"].astype(float)
    df["target_landing_y_norm"] = df["landing_y_norm"].astype(float)

    return df


def engineer_dataset_features(
    cleaned_df: pd.DataFrame, gamma: float = 0.90, horizon_cap: int = 20
) -> pd.DataFrame:
    """Iterates through all rallies in cleaned_df and constructs the unified feature tensor.

    Args:
        cleaned_df: Cleaned DataFrame output from clean_match_rallies.
        gamma: Temporal discount factor.
        horizon_cap: Maximum temporal discount stroke horizon.

    Returns:
        Master feature DataFrame ready for stratified splitting and ML training.
    """
    if cleaned_df.empty:
        return pd.DataFrame()

    rally_groups = cleaned_df.groupby("rally_id", sort=False)
    engineered_dfs = []

    for _, group in rally_groups:
        if len(group) >= 2:
            feat_df = engineer_rally_features(group, gamma=gamma, horizon_cap=horizon_cap)
            if not feat_df.empty:
                engineered_dfs.append(feat_df)

    if not engineered_dfs:
        return pd.DataFrame()

    return pd.concat(engineered_dfs, ignore_index=True)
