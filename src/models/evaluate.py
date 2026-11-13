"""Comprehensive Model Evaluation Suite against Held-Out Test Matches."""

from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import pearsonr
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    log_loss,
    mean_squared_error,
    roc_auc_score,
)
import torch

from src.data.homography import COURT_LENGTH_M, COURT_WIDTH_M
from src.models.landing import LandingDataset, LandingMLP
from src.models.stroke import TacticalStrokeClassifier
from src.models.win_prob import RallyWinProbabilityEstimator


def _sha256_file(path: Path) -> str:
    """Compute SHA-256 hex digest of a model artifact file."""
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def evaluate_test_split(
    test_path: Path | str = "data/processed/test.parquet",
    models_dir: Path | str = "models",
    output_report: Path | str = "models/eval_report.json",
) -> dict:
    """Execute full evaluation on held-out test tournament matches and serialize report."""
    test_df = pd.read_parquet(test_path)
    models_path = Path(models_dir)

    stroke_model_path = models_path / "stroke_classifier.txt"
    landing_model_path = models_path / "landing_mlp.pt"
    win_model_path = models_path / "win_predictor.txt"

    # 1. Stroke Classifier Evaluation (D-17)
    stroke_model = TacticalStrokeClassifier().load(stroke_model_path)
    probs = stroke_model.predict_proba(test_df)
    y_true_stroke = test_df["target_core_type"].astype(int).to_numpy()

    top1_preds = np.argmax(probs, axis=1)
    top1_acc = float(accuracy_score(y_true_stroke, top1_preds))
    macro_f1 = float(
        f1_score(y_true_stroke, top1_preds, average="macro", zero_division=0)
    )
    multi_log_loss = float(log_loss(y_true_stroke, probs, labels=list(range(10))))

    top3_preds = np.argsort(probs, axis=1)[:, -3:][:, ::-1]
    top3_acc = float(
        np.mean(
            [y_true_stroke[i] in top3_preds[i] for i in range(len(y_true_stroke))]
        )
    )

    sorted_indices = np.argsort(probs, axis=1)[:, ::-1]
    ranks = [
        int(np.where(sorted_indices[i] == y_true_stroke[i])[0][0]) + 1
        for i in range(len(y_true_stroke))
    ]
    mrr = float(np.mean([1.0 / r for r in ranks]))

    stroke_gate_passed = bool(
        (top3_acc >= 0.65)
        and (top1_acc >= 0.40)
        and (macro_f1 >= 0.35)
        and (mrr >= 0.60)
    )

    # 2. Landing MLP Evaluation (D-18)
    landing_model = LandingMLP(emb_dim=8).load(
        landing_model_path, device=torch.device("cpu")
    )
    ds = LandingDataset(test_df, is_train=False)

    with torch.no_grad():
        coords_pred, zone_logits = landing_model(
            ds.continuous, ds.inc_type, ds.inc_zone, ds.player_iso, ds.cand_stroke
        )
        pred_x_m = ((coords_pred[:, 0].numpy() + 1.0) / 2.0) * COURT_WIDTH_M
        pred_y_m = ((coords_pred[:, 1].numpy() + 1.0) / 2.0) * COURT_LENGTH_M
        true_x_m = test_df["target_landing_x_m"].to_numpy()
        true_y_m = test_df["target_landing_y_m"].to_numpy()

        euclidean_errors = np.sqrt(
            (pred_x_m - true_x_m) ** 2 + (pred_y_m - true_y_m) ** 2
        )
        mean_spatial_error = float(np.mean(euclidean_errors))

        zone_preds = torch.argsort(zone_logits, dim=-1, descending=True)[:, :2].numpy()
        true_zones = test_df["target_landing_zone"].clip(1, 10).to_numpy() - 1
        top2_zone_acc = float(
            np.mean([true_zones[i] in zone_preds[i] for i in range(len(true_zones))])
        )

    landing_gate_passed = bool(top2_zone_acc >= 0.60)

    # 3. Win Probability Evaluation (D-19)
    win_model = RallyWinProbabilityEstimator().load(win_model_path)
    pred_win = win_model.predict(test_df)
    true_win = test_df["target_win_prob"].astype(float).to_numpy()

    corr, _ = pearsonr(pred_win, true_win)
    pearson_r = float(corr)
    mse = float(mean_squared_error(true_win, pred_win))

    terminal_mask = test_df["strokes_remaining"] <= 2
    y_terminal_true = test_df.loc[terminal_mask, "is_rally_winner"].astype(int).to_numpy()
    y_terminal_pred = pred_win[terminal_mask.to_numpy()]
    terminal_roc_auc = float(roc_auc_score(y_terminal_true, y_terminal_pred))

    win_gate_passed = bool(
        (pearson_r >= 0.40) and (mse <= 0.08) and (terminal_roc_auc >= 0.75)
    )

    all_gates_passed = bool(
        stroke_gate_passed and landing_gate_passed and win_gate_passed
    )

    report = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "dataset_path": str(test_path),
        "dataset_rows": int(len(test_df)),
        "terminal_rows": int(terminal_mask.sum()),
        "artifact_sha256": {
            "stroke_classifier": _sha256_file(stroke_model_path),
            "landing_mlp": _sha256_file(landing_model_path),
            "win_predictor": _sha256_file(win_model_path),
        },
        "stroke_classifier": {
            "top1_accuracy": round(top1_acc, 6),
            "top3_accuracy": round(top3_acc, 6),
            "macro_f1": round(macro_f1, 6),
            "log_loss": round(multi_log_loss, 6),
            "mrr": round(mrr, 6),
            "gate_passed": stroke_gate_passed,
        },
        "landing_mlp": {
            "mean_euclidean_error_m": round(mean_spatial_error, 6),
            "top2_zone_accuracy": round(top2_zone_acc, 6),
            "gate_passed": landing_gate_passed,
        },
        "win_probability": {
            "pearson_r": round(pearson_r, 6),
            "mse": round(mse, 6),
            "terminal_roc_auc": round(terminal_roc_auc, 6),
            "gate_passed": win_gate_passed,
        },
        "all_gates_passed": all_gates_passed,
    }

    out_file = Path(output_report)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    return report


def main() -> None:
    """Run held-out test split evaluation and print formatted acceptance gate table."""
    report = evaluate_test_split()
    sc = report["stroke_classifier"]
    lm = report["landing_mlp"]
    wp = report["win_probability"]

    print("=" * 72)
    print(f"ShuttleCoach SEA - Held-Out Test Evaluation ({report['dataset_rows']} rows)")
    print("=" * 72)
    print(
        f"{'Model / Metric':<36} | {'Value':>10} | {'Gate':>10} | {'Status':>6}"
    )
    print("-" * 72)
    print(
        f"{'Stroke Top-1 Accuracy':<36} | {sc['top1_accuracy']*100:>9.2f}% | {'>= 40.00%':>10} | {'PASS' if sc['top1_accuracy'] >= 0.40 else 'FAIL':>6}"
    )
    print(
        f"{'Stroke Top-3 Accuracy':<36} | {sc['top3_accuracy']*100:>9.2f}% | {'>= 65.00%':>10} | {'PASS' if sc['top3_accuracy'] >= 0.65 else 'FAIL':>6}"
    )
    print(
        f"{'Stroke Macro F1':<36} | {sc['macro_f1']:>10.4f} | {'>= 0.3500':>10} | {'PASS' if sc['macro_f1'] >= 0.35 else 'FAIL':>6}"
    )
    print(
        f"{'Stroke MRR':<36} | {sc['mrr']:>10.4f} | {'>= 0.6000':>10} | {'PASS' if sc['mrr'] >= 0.60 else 'FAIL':>6}"
    )
    print(
        f"{'Stroke Multi-Class Log-Loss':<36} | {sc['log_loss']:>10.4f} | {'audit':>10} | {'INFO':>6}"
    )
    print("-" * 72)
    print(
        f"{'Landing 9-Zone Top-2 Accuracy':<36} | {lm['top2_zone_accuracy']*100:>9.2f}% | {'>= 60.00%':>10} | {'PASS' if lm['top2_zone_accuracy'] >= 0.60 else 'FAIL':>6}"
    )
    print(
        f"{'Landing Mean Euclidean Error (m)':<36} | {lm['mean_euclidean_error_m']:>10.4f} | {'audit':>10} | {'INFO':>6}"
    )
    print("-" * 72)
    print(
        f"{'Win Prob Pearson r':<36} | {wp['pearson_r']:>10.4f} | {'>= 0.4000':>10} | {'PASS' if wp['pearson_r'] >= 0.40 else 'FAIL':>6}"
    )
    print(
        f"{'Win Prob MSE':<36} | {wp['mse']:>10.4f} | {'<= 0.0800':>10} | {'PASS' if wp['mse'] <= 0.08 else 'FAIL':>6}"
    )
    print(
        f"{'Win Prob Terminal ROC-AUC':<36} | {wp['terminal_roc_auc']:>10.4f} | {'>= 0.7500':>10} | {'PASS' if wp['terminal_roc_auc'] >= 0.75 else 'FAIL':>6}"
    )
    print("=" * 72)
    print(f"ALL GATES PASSED: {report['all_gates_passed']}")

    assert report["all_gates_passed"], "One or more Phase 3 acceptance gates failed!"


if __name__ == "__main__":
    main()
