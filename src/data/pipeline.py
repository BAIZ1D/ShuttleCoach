"""End-to-end data pipeline orchestrator and serialization engine.

Orchestrates raw match extraction, atomic rally cleaning, metric homography projection,
Markovian lag state feature engineering, and grouped stratified match partitioning,
serializing compressed Parquet datasets, metadata.json, and cryptographic manifest.json.
"""

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
from typing import Any, Optional, Union
import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from src.data.cleaner import (
    CHINESE_TO_CORE_TACTICAL,
    CHINESE_TO_DETAILED,
    CORE_CLASS_TO_CODE,
    CORE_CLASSES,
    clean_match_rallies,
)
from src.data.features import engineer_dataset_features
from src.data.homography import COURT_LENGTH_M, COURT_WIDTH_M, NET_Y_M
from src.data.loader import load_match_catalog, load_match_raw_rallies
from src.data.roster import MASTER_ROSTER
from src.data.splitter import partition_dataset, split_matches_grouped_stratified


def compute_sha256(file_path: Path) -> str:
    """Computes standard SHA-256 cryptographic digest of a file (T-02-08)."""
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()


def run_pipeline(
    raw_dir: Union[Path, str] = "external/CoachAI-Projects",
    out_dir: Union[Path, str] = "data/processed",
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
    gamma: float = 0.90,
    horizon_cap: int = 20,
) -> dict[str, Any]:
    """Executes the complete Phase 2 regional extraction and transformation pipeline.

    Args:
        raw_dir: Root path to raw CoachAI datasets.
        out_dir: Destination directory for parquet and metadata artifacts.
        train_ratio: Training split ratio (default: 0.70).
        val_ratio: Validation split ratio (default: 0.15).
        test_ratio: Test split ratio (default: 0.15).
        seed: Random seed for deterministic match partitioning.
        gamma: Temporal discount factor.
        horizon_cap: Temporal horizon cap.

    Returns:
        Summary dictionary containing row counts, paths, and checksums.
    """
    raw_path = Path(raw_dir).resolve()
    out_path = Path(out_dir).resolve()
    out_path.mkdir(parents=True, exist_ok=True)

    print(f"[*] Ingesting match catalog from {raw_path}...")
    catalog = load_match_catalog(raw_path, only_sea=True)
    print(f"[+] Discovered {len(catalog)} unique Southeast Asian tournament matches.")

    match_dfs: list[pd.DataFrame] = []
    processed_catalog: list[Any] = []

    for idx, match_meta in enumerate(catalog, 1):
        try:
            raw_rallies = load_match_raw_rallies(match_meta, raw_path)
            if raw_rallies.empty:
                continue

            cleaned_rallies = clean_match_rallies(
                raw_rallies, match_meta.homography_matrix
            )
            if cleaned_rallies.empty:
                continue

            feat_rallies = engineer_dataset_features(
                cleaned_rallies, gamma=gamma, horizon_cap=horizon_cap
            )
            if feat_rallies.empty:
                continue

            match_dfs.append(feat_rallies)
            processed_catalog.append(match_meta)
        except Exception as e:
            print(f"[!] Warning: error processing {match_meta.video_folder}: {e}")

    if not match_dfs:
        raise RuntimeError("No valid rally data extracted across all matches.")

    master_df = pd.concat(match_dfs, ignore_index=True)
    print(f"[+] Total clean stroke rows extracted: {len(master_df)}")

    # Grouped match-level stratified split (D-16)
    print(f"[*] Partitioning {len(processed_catalog)} matches into 70/15/15 splits (seed={seed})...")
    train_ids, val_ids, test_ids = split_matches_grouped_stratified(
        processed_catalog,
        train_ratio=train_ratio,
        val_ratio=val_ratio,
        test_ratio=test_ratio,
        seed=seed,
    )

    train_df, val_df, test_df = partition_dataset(
        master_df, train_ids, val_ids, test_ids
    )

    print(
        f"[+] Split sizes: Train={len(train_df)} rows ({len(train_ids)} matches), "
        f"Val={len(val_df)} rows ({len(val_ids)} matches), "
        f"Test={len(test_df)} rows ({len(test_ids)} matches)"
    )

    # Serialize Parquet tables with Snappy compression (D-17)
    parquet_files = {
        "train": out_path / "train.parquet",
        "val": out_path / "val.parquet",
        "test": out_path / "test.parquet",
    }

    for name, split_df in [("train", train_df), ("val", val_df), ("test", test_df)]:
        table = pa.Table.from_pandas(split_df)
        pq.write_table(table, parquet_files[name], compression="snappy")
        print(f"[+] Wrote {parquet_files[name]} ({len(split_df)} rows)")

    # Build normalization statistics for continuous spatial features
    coord_cols = [
        "player_x_m", "player_y_m", "opponent_x_m", "opponent_y_m",
        "landing_x_m", "landing_y_m"
    ]
    norm_stats = {}
    for col in coord_cols:
        norm_stats[col] = {
            "mean": float(master_df[col].mean()),
            "std": float(master_df[col].std()),
            "min": float(master_df[col].min()),
            "max": float(master_df[col].max()),
        }

    # Generate metadata.json
    metadata = {
        "dataset_name": "ShuttleCoach SEA Processed Corpus",
        "version": "1.0.0",
        "creation_timestamp": datetime.now(timezone.utc).isoformat(),
        "total_rows": len(master_df),
        "total_matches": len(processed_catalog),
        "banned_flaws": True,
        "court_geometry": {
            "width_m": COURT_WIDTH_M,
            "length_m": COURT_LENGTH_M,
            "net_y_m": NET_Y_M,
        },
        "class_mappings": {
            "core_classes": CORE_CLASSES,
            "core_class_to_code": CORE_CLASS_TO_CODE,
            "chinese_to_core": CHINESE_TO_CORE_TACTICAL,
            "chinese_to_detailed": CHINESE_TO_DETAILED,
        },
        "landing_grid": {
            "zones": list(range(1, 11)),
            "zone_labels": {
                "1": "Forecourt Left",
                "2": "Forecourt Center",
                "3": "Forecourt Right",
                "4": "Midcourt Left",
                "5": "Midcourt Center",
                "6": "Midcourt Right",
                "7": "Rearcourt Left",
                "8": "Rearcourt Center",
                "9": "Rearcourt Right",
                "10": "Out-of-bounds",
            },
        },
        "normalization_statistics": norm_stats,
        "roster_summary": {
            name: {
                "country": prof.country_code,
                "dominant_hand": prof.dominant_hand,
                "gender": prof.gender,
            }
            for name, prof in sorted(MASTER_ROSTER.items())
        },
    }

    metadata_path = out_path / "metadata.json"
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)
    print(f"[+] Wrote {metadata_path}")

    # Compute SHA-256 checksums
    checksums = {
        "train.parquet": compute_sha256(parquet_files["train"]),
        "val.parquet": compute_sha256(parquet_files["val"]),
        "test.parquet": compute_sha256(parquet_files["test"]),
        "metadata.json": compute_sha256(metadata_path),
    }

    # Generate manifest.json (D-19, T-02-08)
    class_dist = master_df["core_type"].value_counts().to_dict()
    regional_dist = master_df["player_iso"].value_counts().to_dict()

    manifest = {
        "manifest_version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "seed": seed,
        "gamma": gamma,
        "horizon_cap": horizon_cap,
        "row_counts": {
            "train": len(train_df),
            "val": len(val_df),
            "test": len(test_df),
            "total": len(master_df),
        },
        "match_counts": {
            "train": len(train_ids),
            "val": len(val_ids),
            "test": len(test_ids),
            "total": len(processed_catalog),
        },
        "class_distribution": class_dist,
        "regional_distribution": regional_dist,
        "sha256_checksums": checksums,
    }

    manifest_path = out_path / "manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[+] Wrote {manifest_path}")

    return {
        "total_rows": len(master_df),
        "train_rows": len(train_df),
        "val_rows": len(val_df),
        "test_rows": len(test_df),
        "checksums": checksums,
        "out_dir": str(out_path),
    }


def main():
    parser = argparse.ArgumentParser(
        description="ShuttleCoach SEA Data Extraction & Preprocessing Pipeline"
    )
    parser.add_argument(
        "--raw-dir",
        type=str,
        default="external/CoachAI-Projects",
        help="Path to raw CoachAI dataset directory",
    )
    parser.add_argument(
        "--out-dir",
        type=str,
        default="data/processed",
        help="Path to destination directory for processed datasets",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed for grouped stratified splitting",
    )
    parser.add_argument(
        "--gamma",
        type=float,
        default=0.90,
        help="Temporal discount factor for win value target",
    )
    parser.add_argument(
        "--horizon-cap",
        type=int,
        default=20,
        help="Temporal horizon cap for marathon rallies",
    )
    args = parser.parse_args()

    run_pipeline(
        raw_dir=args.raw_dir,
        out_dir=args.out_dir,
        seed=args.seed,
        gamma=args.gamma,
        horizon_cap=args.horizon_cap,
    )


if __name__ == "__main__":
    main()
