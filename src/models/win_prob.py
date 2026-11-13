"""LightGBM Rally Win Probability Regressor conditioned on Candidate Shot."""

from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from scipy.stats import pearsonr
from sklearn.metrics import mean_squared_error

# T-point coordinates on BWF singles court (meters)
PLAYER_T_X_M: float = 2.59
PLAYER_T_Y_M: float = 3.35
OPPONENT_T_X_M: float = 2.59
OPPONENT_T_Y_M: float = 10.05


class RallyWinProbabilityEstimator:
    """Estimates expected point conversion for candidate strokes and target landing locations."""

    FEATURE_COLS = [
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
        "dx_opp",
        "dy_opp",
        "dist_opp",
        "dist_t_player",
        "dist_t_opponent",
        "candidate_stroke",
        "candidate_landing_x_m",
        "candidate_landing_y_m",
        "candidate_landing_zone",
        "opp_disp_to_landing",
    ]

    def __init__(
        self,
        n_estimators: int = 200,
        learning_rate: float = 0.04,
        num_leaves: int = 63,
    ):
        self.model: lgb.LGBMRegressor | lgb.Booster = lgb.LGBMRegressor(
            objective="regression",
            n_estimators=n_estimators,
            learning_rate=learning_rate,
            num_leaves=num_leaves,
            subsample=0.8,
            colsample_bytree=0.8,
            random_state=42,
            n_jobs=4,
            verbose=-1,
        )

    def prepare_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Prepare 25 tabular + geometric displacement features for win estimation."""
        data = df.copy()

        # Serve sentinel handler (D-24)
        serve_mask = data["ball_round"] == 1
        data.loc[serve_mask, "incoming_core_type_code"] = 10
        data.loc[serve_mask, "incoming_landing_x_m"] = data.loc[
            serve_mask, "player_x_m"
        ]
        data.loc[serve_mask, "incoming_landing_y_m"] = data.loc[
            serve_mask, "player_y_m"
        ]
        data.loc[serve_mask, "incoming_landing_zone"] = 0
        data["is_serve"] = serve_mask.astype(int)

        # Guard residual NaNs
        data["incoming_landing_x_m"] = data["incoming_landing_x_m"].fillna(
            data["player_x_m"]
        )
        data["incoming_landing_y_m"] = data["incoming_landing_y_m"].fillna(
            data["player_y_m"]
        )
        data["incoming_core_type_code"] = (
            data["incoming_core_type_code"].fillna(10).astype(int)
        )
        data["incoming_landing_zone"] = (
            data["incoming_landing_zone"].fillna(0).astype(int)
        )

        # Match pressure metrics
        data["score_differential"] = data["acting_score"] - data["opponent_score"]
        data["is_game_point"] = (
            (data["acting_score"] >= 20) | (data["opponent_score"] >= 20)
        ).astype(int)
        data["clutch_score"] = data["is_game_point"] * (
            1.0 / (1.0 + np.abs(data["score_differential"]))
        )

        # Geometric displacement features
        data["dx_opp"] = data["opponent_x_m"] - data["player_x_m"]
        data["dy_opp"] = data["opponent_y_m"] - data["player_y_m"]
        data["dist_opp"] = np.sqrt(data["dx_opp"] ** 2 + data["dy_opp"] ** 2)
        data["dist_t_player"] = np.sqrt(
            (data["player_x_m"] - PLAYER_T_X_M) ** 2
            + (data["player_y_m"] - PLAYER_T_Y_M) ** 2
        )
        data["dist_t_opponent"] = np.sqrt(
            (data["opponent_x_m"] - OPPONENT_T_X_M) ** 2
            + (data["opponent_y_m"] - OPPONENT_T_Y_M) ** 2
        )

        # Candidate features fallback when training/evaluating on dataset targets
        if "candidate_stroke" not in data.columns and "target_core_type" in data.columns:
            data["candidate_stroke"] = data["target_core_type"]
            data["candidate_landing_x_m"] = data["target_landing_x_m"]
            data["candidate_landing_y_m"] = data["target_landing_y_m"]
            data["candidate_landing_zone"] = data["target_landing_zone"]

        # Opponent displacement to candidate landing spot
        data["opp_disp_to_landing"] = np.sqrt(
            (data["candidate_landing_x_m"] - data["opponent_x_m"]) ** 2
            + (data["candidate_landing_y_m"] - data["opponent_y_m"]) ** 2
        )

        return data[self.FEATURE_COLS]

    def fit(
        self, train_df: pd.DataFrame, target_col: str = "target_win_prob"
    ) -> "RallyWinProbabilityEstimator":
        """Fit the LightGBM regressor on temporal discounted win probability targets."""
        X = self.prepare_features(train_df)
        y = train_df[target_col].astype(float)
        self.model.fit(X, y)
        return self

    def predict(self, df: pd.DataFrame) -> np.ndarray:
        """Predict expected point conversion probability strictly clipped to [0.0, 1.0]."""
        X = self.prepare_features(df)
        preds = np.asarray(self.model.predict(X), dtype=np.float64)
        return np.clip(preds, 0.0, 1.0)

    def save(self, model_path: Path | str) -> None:
        """Serialize LightGBM booster to text format."""
        p = Path(model_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(self.model, lgb.Booster):
            self.model.save_model(str(p))
        else:
            self.model.booster_.save_model(str(p))

    def load(self, model_path: Path | str) -> "RallyWinProbabilityEstimator":
        """Load LightGBM booster from text file and verify feature schema integrity."""
        booster = lgb.Booster(model_file=str(model_path))
        if booster.num_feature() != len(self.FEATURE_COLS):
            raise ValueError(
                f"Expected {len(self.FEATURE_COLS)} features in loaded booster, "
                f"got {booster.num_feature()}"
            )
        self.model = booster
        return self


def main() -> None:
    """Train RallyWinProbabilityEstimator on processed splits and verify acceptance gate."""
    train_path = Path("data/processed/train.parquet")
    val_path = Path("data/processed/val.parquet")
    model_path = Path("models/win_predictor.txt")

    train_df = pd.read_parquet(train_path)
    val_df = pd.read_parquet(val_path)

    estimator = RallyWinProbabilityEstimator().fit(train_df)
    val_preds = estimator.predict(val_df)
    val_targets = val_df["target_win_prob"].astype(float).values

    pearson_r, _ = pearsonr(val_targets, val_preds)
    mse = mean_squared_error(val_targets, val_preds)

    print(
        f"Validation Metrics -> Pearson r: {pearson_r:.4f} | MSE: {mse:.4f}"
    )
    assert pearson_r >= 0.40, (
        f"Validation Pearson r {pearson_r:.4f} below 0.40 gate (D-19)"
    )
    assert mse <= 0.08, f"Validation MSE {mse:.4f} above 0.08 gate (D-19)"

    estimator.save(model_path)
    print(f"Saved RallyWinProbabilityEstimator to {model_path}")


if __name__ == "__main__":
    main()
