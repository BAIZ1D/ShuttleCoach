"""LightGBM Tactical Stroke Classifier with Smoothed Class Weighting."""

from pathlib import Path
from typing import Optional

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, top_k_accuracy_score


class TacticalStrokeClassifier:
    """Classifies shot selection across 10 core BWF tactical stroke categories."""

    FEATURE_COLS: list[str] = [
        "player_x_m",
        "player_y_m",
        "opponent_x_m",
        "opponent_y_m",
        "incoming_core_type_code",
        "incoming_landing_x_m",
        "incoming_landing_y_m",
        "incoming_landing_zone",
        "is_serve",
        "acting_score",
        "opponent_score",
        "score_differential",
        "is_game_point",
        "clutch_score",
        "ball_round",
        "player_iso_code",
        "opponent_iso_code",
    ]

    ISO_MAP: dict[str, int] = {"INA": 0, "MAS": 1, "THA": 2, "OTHER": 3}

    CORE_CLASSES: dict[int, str] = {
        0: "smash",
        1: "drop",
        2: "clear",
        3: "drive",
        4: "net shot",
        5: "lob",
        6: "push/rush",
        7: "defensive shot",
        8: "short service",
        9: "long service",
    }

    def __init__(
        self,
        n_estimators: int = 120,
        learning_rate: float = 0.08,
        num_leaves: int = 31,
    ) -> None:
        self.n_estimators = n_estimators
        self.learning_rate = learning_rate
        self.num_leaves = num_leaves
        self.model: lgb.LGBMClassifier | lgb.Booster = self._build_estimator(
            n_estimators=n_estimators,
            learning_rate=learning_rate,
            num_leaves=num_leaves,
        )
        self.best_params_: dict[str, float | int] = {
            "n_estimators": n_estimators,
            "learning_rate": learning_rate,
            "num_leaves": num_leaves,
        }

    @staticmethod
    def _build_estimator(
        n_estimators: int, learning_rate: float, num_leaves: int
    ) -> lgb.LGBMClassifier:
        return lgb.LGBMClassifier(
            objective="multiclass",
            num_class=10,
            n_estimators=n_estimators,
            learning_rate=learning_rate,
            num_leaves=num_leaves,
            random_state=42,
            n_jobs=4,  # M1 Firestorm cores
            verbose=-1,
        )

    def prepare_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Engineer and sanitize the 17 tabular features for stroke classification."""
        data = df.copy()

        # Serve sentinel handler (D-24)
        serve_mask = data["ball_round"] == 1
        data.loc[serve_mask, "incoming_core_type_code"] = 10
        data.loc[serve_mask, "incoming_landing_x_m"] = data.loc[serve_mask, "player_x_m"]
        data.loc[serve_mask, "incoming_landing_y_m"] = data.loc[serve_mask, "player_y_m"]
        data.loc[serve_mask, "incoming_landing_zone"] = 0
        data["is_serve"] = serve_mask.astype(int)

        data["score_differential"] = data["acting_score"] - data["opponent_score"]
        data["is_game_point"] = (
            (data["acting_score"] >= 20) | (data["opponent_score"] >= 20)
        ).astype(int)
        data["clutch_score"] = data["is_game_point"] * (
            1.0 / (1.0 + np.abs(data["score_differential"]))
        )

        if "player_iso" in data.columns:
            player_iso_series = data["player_iso"]
        elif "persona" in data.columns:
            player_iso_series = data["persona"].replace({"Neutral": "OTHER"})
        else:
            player_iso_series = pd.Series("OTHER", index=data.index)

        if "opponent_iso" in data.columns:
            opp_iso_series = data["opponent_iso"]
        else:
            opp_iso_series = pd.Series("OTHER", index=data.index)

        data["player_iso_code"] = (
            player_iso_series.map(self.ISO_MAP).fillna(3).astype(int)
        )
        data["opponent_iso_code"] = (
            opp_iso_series.map(self.ISO_MAP).fillna(3).astype(int)
        )

        return data[self.FEATURE_COLS]

    @staticmethod
    def _compute_smoothed_weights(y: pd.Series) -> pd.Series:
        """Compute smoothed inverse sqrt class frequency weights normalized to mean 1.0 (D-04)."""
        counts = y.value_counts().sort_index()
        weights_dict = {c: 1.0 / np.sqrt(count) for c, count in counts.items()}
        mean_w = float(np.mean(list(weights_dict.values())))
        weights_dict = {c: w / mean_w for c, w in weights_dict.items()}
        return y.map(weights_dict).astype(float)

    def fit(
        self,
        train_df: pd.DataFrame,
        target_col: str = "target_core_type",
        val_df: Optional[pd.DataFrame] = None,
    ) -> "TacticalStrokeClassifier":
        """Train LightGBM classifier with optional deterministic validation grid search."""
        X_train = self.prepare_features(train_df)
        y_train = train_df[target_col].astype(int)
        sample_weights = self._compute_smoothed_weights(y_train)

        if val_df is not None and not val_df.empty:
            X_val = self.prepare_features(val_df)
            y_val = val_df[target_col].astype(int)
            best_top3 = -1.0
            best_model: Optional[lgb.LGBMClassifier] = None
            best_params: dict[str, float | int] = {}

            for num_leaves in [15, 31, 63]:
                for lr in [0.03, 0.05, 0.08]:
                    candidate = self._build_estimator(
                        n_estimators=self.n_estimators,
                        learning_rate=lr,
                        num_leaves=num_leaves,
                    )
                    candidate.fit(X_train, y_train, sample_weight=sample_weights)
                    val_probs = candidate.predict_proba(X_val)
                    top3 = float(
                        top_k_accuracy_score(
                            y_val, val_probs, k=3, labels=list(range(10))
                        )
                    )
                    if top3 > best_top3:
                        best_top3 = top3
                        best_model = candidate
                        best_params = {
                            "n_estimators": self.n_estimators,
                            "learning_rate": lr,
                            "num_leaves": num_leaves,
                        }

            assert best_model is not None
            self.model = best_model
            self.best_params_ = best_params
            self.learning_rate = float(best_params["learning_rate"])
            self.num_leaves = int(best_params["num_leaves"])
        else:
            estimator = self._build_estimator(
                n_estimators=self.n_estimators,
                learning_rate=self.learning_rate,
                num_leaves=self.num_leaves,
            )
            estimator.fit(X_train, y_train, sample_weight=sample_weights)
            self.model = estimator

        return self

    def predict_proba(self, df: pd.DataFrame) -> np.ndarray:
        """Predict (N, 10) probability simplex across the 10 core stroke classes."""
        X = self.prepare_features(df)
        if isinstance(self.model, lgb.Booster):
            probs = np.asarray(self.model.predict(X), dtype=np.float64)
        else:
            probs = np.asarray(self.model.predict_proba(X), dtype=np.float64)
        # Ensure exact row-wise simplex normalization
        row_sums = probs.sum(axis=1, keepdims=True)
        row_sums = np.where(row_sums == 0.0, 1.0, row_sums)
        return probs / row_sums

    def predict_top3(self, df: pd.DataFrame) -> list[list[int]]:
        """Return Top-3 stroke indices sorted descending by probability for each row."""
        probs = self.predict_proba(df)
        return [np.argsort(prob)[-3:][::-1].tolist() for prob in probs]

    def save(self, model_path: Path | str) -> None:
        """Save LightGBM booster model to text file."""
        p = Path(model_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        booster = (
            self.model
            if isinstance(self.model, lgb.Booster)
            else self.model.booster_
        )
        booster.save_model(str(p))

    def load(self, model_path: Path | str) -> "TacticalStrokeClassifier":
        """Load LightGBM booster model from text file."""
        self.model = lgb.Booster(model_file=str(model_path))
        return self


def main() -> None:
    """Train TacticalStrokeClassifier on processed splits, validate, and save."""
    train_df = pd.read_parquet("data/processed/train.parquet")
    val_df = pd.read_parquet("data/processed/val.parquet")

    clf = TacticalStrokeClassifier()
    clf.fit(train_df, target_col="target_core_type", val_df=val_df)

    val_probs = clf.predict_proba(val_df)
    y_val = val_df["target_core_type"].astype(int).to_numpy()
    y_pred = np.argmax(val_probs, axis=1)

    top1_acc = float(accuracy_score(y_val, y_pred))
    top3_acc = float(top_k_accuracy_score(y_val, val_probs, k=3, labels=list(range(10))))
    macro_f1 = float(f1_score(y_val, y_pred, average="macro"))

    print(f"Best params: {clf.best_params_}")
    print(
        f"Validation metrics -> Top-1: {top1_acc:.4f} | "
        f"Top-3: {top3_acc:.4f} | Macro-F1: {macro_f1:.4f}"
    )

    assert top3_acc >= 0.65, f"Validation Top-3 accuracy {top3_acc:.4f} < 0.65"

    model_path = Path("models/stroke_classifier.txt")
    clf.save(model_path)
    print(f"Saved stroke classifier to {model_path}")


if __name__ == "__main__":
    main()
