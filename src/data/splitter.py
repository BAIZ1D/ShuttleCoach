"""Grouped match-level stratified dataset partitioning.

Partitions matches into 70% Train, 15% Validation, and 15% Test splits grouped strictly
by match_id to eliminate data leakage across sets, stratifying across Southeast Asian
nationalities (INA, MAS, THA) to maintain balanced regional representation.
"""

from collections import defaultdict
from typing import Sequence, Union
import numpy as np
import pandas as pd

from src.data.loader import MatchMetadata


def split_matches_grouped_stratified(
    match_catalog: Union[pd.DataFrame, Sequence[MatchMetadata], list[dict]],
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
) -> tuple[list[str], list[str], list[str]]:
    """Partitions match IDs into train, val, and test splits grouped by match_id (D-16).

    Stratifies by regional_stratum (INA, MAS, THA, OTHER) to prevent regional bias.
    Guarantees that no match_id appears in more than one partition (T-02-07).

    Args:
        match_catalog: MatchMetadata sequence or DataFrame containing 'match_id' and 'regional_stratum'.
        train_ratio: Proportion of matches for training (default: 0.70).
        val_ratio: Proportion of matches for validation (default: 0.15).
        test_ratio: Proportion of matches for test (default: 0.15).
        seed: Random seed for deterministic reproducibility.

    Returns:
        Tuple of (train_match_ids, val_match_ids, test_match_ids).

    Raises:
        ValueError: If partition ratios do not sum to 1.0 or if match_catalog is empty.
    """
    if abs((train_ratio + val_ratio + test_ratio) - 1.0) > 1e-4:
        raise ValueError("Train, validation, and test ratios must sum to 1.0")

    rng = np.random.default_rng(seed)

    # Bucket matches by primary regional stratum
    strata: dict[str, list[str]] = defaultdict(list)

    if isinstance(match_catalog, pd.DataFrame):
        for _, row in match_catalog.iterrows():
            mid = str(row["match_id"]).strip()
            stratum = str(row.get("regional_stratum", "OTHER")).strip()
            strata[stratum].append(mid)
    else:
        for item in match_catalog:
            if isinstance(item, MatchMetadata):
                mid = item.match_id
                stratum = item.regional_stratum
            elif isinstance(item, dict):
                mid = str(item["match_id"])
                stratum = str(item.get("regional_stratum", "OTHER"))
            else:
                raise TypeError(f"Unsupported item type in match_catalog: {type(item)}")
            strata[stratum].append(mid)

    if not strata:
        raise ValueError("Match catalog is empty: cannot partition dataset.")

    train_ids: list[str] = []
    val_ids: list[str] = []
    test_ids: list[str] = []

    # Allocate per stratum
    for stratum, mids in sorted(strata.items()):
        # Deterministically shuffle match IDs
        shuffled = [str(x) for x in rng.permutation(mids)]
        n = len(shuffled)

        if n == 1:
            # Single match stratum assigned to train
            train_ids.extend(shuffled)
            continue
        elif n == 2:
            train_ids.append(shuffled[0])
            val_ids.append(shuffled[1])
            continue

        n_val = max(1, int(round(n * val_ratio)))
        n_test = max(1, int(round(n * test_ratio)))
        n_train = n - n_val - n_test

        if n_train < 1:
            n_train = 1
            if n_val > 1:
                n_val -= 1
            elif n_test > 1:
                n_test -= 1

        train_ids.extend(shuffled[:n_train])
        val_ids.extend(shuffled[n_train : n_train + n_val])
        test_ids.extend(shuffled[n_train + n_val :])

    # Assert strict zero data leakage across partitions (T-02-07)
    train_set = set(train_ids)
    val_set = set(val_ids)
    test_set = set(test_ids)

    leak_tv = train_set & val_set
    leak_tt = train_set & test_set
    leak_vt = val_set & test_set

    if leak_tv or leak_tt or leak_vt:
        raise AssertionError(
            f"Data leakage detected! Train-Val: {leak_tv}, Train-Test: {leak_tt}, Val-Test: {leak_vt}"
        )

    return train_ids, val_ids, test_ids


def partition_dataset(
    features_df: pd.DataFrame,
    train_ids: Sequence[str],
    val_ids: Sequence[str],
    test_ids: Sequence[str],
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Partitions a master feature DataFrame into train, val, and test splits by match_id.

    Args:
        features_df: Consolidated DataFrame containing all extracted match features.
        train_ids: List of match IDs assigned to train.
        val_ids: List of match IDs assigned to validation.
        test_ids: List of match IDs assigned to test.

    Returns:
        Tuple of (train_df, val_df, test_df).

    Raises:
        AssertionError: If total row count across splits does not equal input row count.
    """
    train_set = set(train_ids)
    val_set = set(val_ids)
    test_set = set(test_ids)

    match_series = features_df["match_id"].astype(str)

    train_df = features_df[match_series.isin(train_set)].copy().reset_index(drop=True)
    val_df = features_df[match_series.isin(val_set)].copy().reset_index(drop=True)
    test_df = features_df[match_series.isin(test_set)].copy().reset_index(drop=True)

    total_split_rows = len(train_df) + len(val_df) + len(test_df)
    if total_split_rows != len(features_df):
        missing_count = len(features_df) - total_split_rows
        raise AssertionError(
            f"Row count mismatch in dataset partition: {total_split_rows} vs {len(features_df)} "
            f"({missing_count} rows omitted or unassigned)."
        )

    return train_df, val_df, test_df
