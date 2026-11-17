"""Compact LightGBM Kinematic Incoming-Shot Classifier for v2.0 Camera Perception."""

from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, top_k_accuracy_score

from src.models.stroke import TacticalStrokeClassifier


class KinematicShotClassifier:
    """Classifies incoming badminton shots across 10 core BWF stroke classes.

    Uses 8 domain-invariant kinematic and court-geometry features designed to
    match both ShuttleSet parquet trajectories and live browser homography
    trajectories (`frontend/src/perception/kinematicClassifier.ts`).
    """

    KINEMATIC_FEATURE_COLS: list[str] = [
        "launch_angle_rad",
        "vertical_apex_norm",
        "initial_speed_mps",
        "flight_dx_m",
        "flight_dy_m",
        "opp_depth_y_m",
        "is_overhead",
        "is_near_net",
    ]

    CORE_CLASSES: dict[int, str] = TacticalStrokeClassifier.CORE_CLASSES

    def __init__(
        self,
        n_estimators: int = 40,
        max_depth: int = 5,
        learning_rate: float = 0.1,
        num_leaves: int = 15,
        random_state: int = 42,
        n_jobs: int = 4,
    ) -> None:
        self.n_estimators = n_estimators
        self.max_depth = max_depth
        self.learning_rate = learning_rate
        self.num_leaves = num_leaves
        self.random_state = random_state
        self.n_jobs = n_jobs
        self.model: lgb.LGBMClassifier | lgb.Booster = self._build_estimator()

    def _build_estimator(self) -> lgb.LGBMClassifier:
        return lgb.LGBMClassifier(
            objective="multiclass",
            num_class=len(self.CORE_CLASSES),
            max_depth=self.max_depth,
            n_estimators=self.n_estimators,
            learning_rate=self.learning_rate,
            num_leaves=self.num_leaves,
            random_state=self.random_state,
            n_jobs=self.n_jobs,
            verbose=-1,
        )

    @staticmethod
    def _safe_col(df: pd.DataFrame, col: str, default: float = 0.0) -> np.ndarray:
        """Extract a numeric column as float64, replacing non-finite values with default."""
        if col not in df.columns:
            return np.full(len(df), default, dtype=np.float64)
        arr = pd.to_numeric(df[col], errors="coerce").to_numpy(dtype=np.float64)
        return np.where(np.isfinite(arr), arr, default)

    @classmethod
    def prepare_features(cls, df: pd.DataFrame) -> pd.DataFrame:
        """Compute the 8 domain-invariant float32 kinematic features from trajectory columns.

        Formulas mirrored by `frontend/src/perception/kinematicClassifier.ts`:
        - `flight_dx_m`: `clip(landing_x_m - player_x_m, -6.5, 6.5)`
        - `flight_dy_m`: `clip(|landing_y_m - player_y_m|, 0.0, 14.0)`
        - `is_overhead`: `1.0` if `hit_height == 1` else `0.0`
        - `is_near_net`: `1.0` if `|6.70 - player_y_m| <= 1.98` else `0.0`
        - `opp_depth_y_m`: `clip(|opponent_y_m - 6.70|, 0.0, 6.70)`
        - `flight_dist`: `hypot(flight_dx_m, flight_dy_m)`
        - `release_z`: `2.40` if `is_overhead > 0.5` else `1.05`
        - `launch_angle_rad`:
            - if `is_overhead > 0.5`: `clip(atan2(0.08 * d - 0.35 * release_z, max(0.5 * d, 1.0)), -0.6, 1.3)`
            - else: `clip(atan2(1.55 - release_z + 0.14 * d, max(0.5 * d, 0.8)), -0.6, 1.3)`
          where `d = clip(flight_dist, 0.5, 14.0)`.
        - `vertical_apex_norm`:
            `clip(max(release_z, release_z + 0.22 * d * max(sin(launch_angle_rad), 0) + 0.15 * (1 - is_overhead) * min(d / 6.0, 1.5)) / 6.0, 0.0, 1.0)`
        - `initial_speed_mps`:
            `clip(10.0 + 3.2 * d + 12.0 * is_overhead * (1.0 - is_near_net), 5.0, 75.0)`
        """
        player_x = cls._safe_col(df, "player_x_m", 2.59)
        player_y = cls._safe_col(df, "player_y_m", 3.35)
        landing_x = cls._safe_col(df, "landing_x_m", 2.59)
        landing_y = cls._safe_col(df, "landing_y_m", 10.05)
        hit_height = cls._safe_col(df, "hit_height", 2.0)
        opponent_y = cls._safe_col(df, "opponent_y_m", 10.05)

        flight_dx_m = np.clip(landing_x - player_x, -6.5, 6.5)
        flight_dy_m = np.clip(np.abs(landing_y - player_y), 0.0, 14.0)
        is_overhead = np.where(hit_height == 1.0, 1.0, 0.0)
        is_near_net = np.where(np.abs(6.70 - player_y) <= 1.98, 1.0, 0.0)
        opp_depth_y_m = np.clip(np.abs(opponent_y - 6.70), 0.0, 6.70)

        flight_dist = np.hypot(flight_dx_m, flight_dy_m)
        d = np.clip(flight_dist, 0.5, 14.0)
        release_z = np.where(is_overhead > 0.5, 2.40, 1.05)

        overhead_angle = np.arctan2(0.08 * d - 0.35 * release_z, np.maximum(0.5 * d, 1.0))
        underhand_angle = np.arctan2(1.55 - release_z + 0.14 * d, np.maximum(0.5 * d, 0.8))
        launch_angle_rad = np.clip(
            np.where(is_overhead > 0.5, overhead_angle, underhand_angle),
            -0.6,
            1.3,
        )

        apex_m = np.maximum(
            release_z,
            release_z
            + 0.22 * d * np.maximum(np.sin(launch_angle_rad), 0.0)
            + 0.15 * (1.0 - is_overhead) * np.minimum(d / 6.0, 1.5),
        )
        vertical_apex_norm = np.clip(apex_m / 6.0, 0.0, 1.0)
        initial_speed_mps = np.clip(
            10.0 + 3.2 * d + 12.0 * is_overhead * (1.0 - is_near_net),
            5.0,
            75.0,
        )

        features = np.column_stack(
            [
                launch_angle_rad,
                vertical_apex_norm,
                initial_speed_mps,
                flight_dx_m,
                flight_dy_m,
                opp_depth_y_m,
                is_overhead,
                is_near_net,
            ]
        )
        features = np.nan_to_num(features, nan=0.0, posinf=0.0, neginf=0.0).astype(
            np.float32
        )
        return pd.DataFrame(features, columns=cls.KINEMATIC_FEATURE_COLS, index=df.index)

    @staticmethod
    def _compute_smoothed_weights(y: pd.Series) -> pd.Series:
        """Compute smoothed inverse-sqrt class frequency weights normalized to mean 1.0."""
        return TacticalStrokeClassifier._compute_smoothed_weights(y)

    def fit(
        self,
        train_df: pd.DataFrame,
        target_col: str = "target_core_type",
    ) -> "KinematicShotClassifier":
        """Train compact LightGBM kinematic classifier with smoothed class weighting."""
        X_train = self.prepare_features(train_df)
        y_train = train_df[target_col].astype(int)
        sample_weights = self._compute_smoothed_weights(y_train)

        estimator = self._build_estimator()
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
        row_sums = probs.sum(axis=1, keepdims=True)
        row_sums = np.where(row_sums == 0.0, 1.0, row_sums)
        return probs / row_sums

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

    def load(self, model_path: Path | str) -> "KinematicShotClassifier":
        """Load LightGBM booster model from text file."""
        self.model = lgb.Booster(model_file=str(model_path))
        return self


def main() -> None:
    """Train KinematicShotClassifier on train.parquet, evaluate on test.parquet, and save."""
    train_df = pd.read_parquet("data/processed/train.parquet")
    test_df = pd.read_parquet("data/processed/test.parquet")

    clf = KinematicShotClassifier()
    clf.fit(train_df, target_col="target_core_type")

    test_probs = clf.predict_proba(test_df)
    y_test = test_df["target_core_type"].astype(int).to_numpy()
    y_pred = np.argmax(test_probs, axis=1)

    top1_acc = float(accuracy_score(y_test, y_pred))
    top3_acc = float(top_k_accuracy_score(y_test, test_probs, k=3, labels=list(range(10))))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro"))

    print(
        f"Test metrics -> Top-1: {top1_acc:.4f} | "
        f"Top-3: {top3_acc:.4f} | Macro-F1: {macro_f1:.4f}"
    )

    assert top3_acc >= 0.65, f"Test Top-3 accuracy {top3_acc:.4f} < 0.65"

    model_path = Path("models/kinematic_classifier.txt")
    clf.save(model_path)
    print(f"Saved kinematic classifier to {model_path}")


if __name__ == "__main__":
    main()
