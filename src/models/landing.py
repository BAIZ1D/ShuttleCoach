"""PyTorch Dual-Target Court Landing Location Neural Network with MPS Acceleration."""

from pathlib import Path
from typing import Optional, Tuple

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, Dataset

from src.data.homography import COURT_LENGTH_M, COURT_WIDTH_M

# Device selector with MPS unified memory optimization (D-23)
DEVICE = torch.device("mps" if torch.backends.mps.is_available() else "cpu")


class LandingDataset(Dataset):
    """PyTorch Dataset extracting continuous features, categoricals, and dual landing targets."""

    CONTINUOUS_COLS = [
        "player_x_norm",
        "player_y_norm",
        "opponent_x_norm",
        "opponent_y_norm",
        "incoming_landing_x_norm",
        "incoming_landing_y_norm",
        "acting_score",
        "opponent_score",
        "score_differential",
        "ball_round",
    ]

    ISO_MAP = {"INA": 0, "MAS": 1, "THA": 2, "OTHER": 3}

    def __init__(self, df: pd.DataFrame, is_train: bool = True):
        self.is_train = is_train
        data = df.copy()

        # Serve sentinel handler (D-24)
        serve_mask = data["ball_round"] == 1
        data.loc[serve_mask, "incoming_core_type_code"] = 10
        data.loc[serve_mask, "incoming_landing_x_norm"] = data.loc[
            serve_mask, "player_x_norm"
        ]
        data.loc[serve_mask, "incoming_landing_y_norm"] = data.loc[
            serve_mask, "player_y_norm"
        ]
        data.loc[serve_mask, "incoming_landing_zone"] = 0

        # Guard against any residual NaNs in incoming landing coords
        data["incoming_landing_x_norm"] = data["incoming_landing_x_norm"].fillna(
            data["player_x_norm"]
        )
        data["incoming_landing_y_norm"] = data["incoming_landing_y_norm"].fillna(
            data["player_y_norm"]
        )

        # Compute score differential if missing
        if "score_differential" not in data.columns:
            data["score_differential"] = data["acting_score"] - data["opponent_score"]

        # Scale scores and round (D-07)
        data["acting_score"] = data["acting_score"].astype(np.float32) / 30.0
        data["opponent_score"] = data["opponent_score"].astype(np.float32) / 30.0
        data["score_differential"] = (
            data["score_differential"].astype(np.float32) / 30.0
        )
        data["ball_round"] = (
            np.minimum(data["ball_round"].astype(np.float32), 20.0) / 20.0
        )

        # Continuous inputs (float32 for MPS compatibility)
        cont_arr = data[self.CONTINUOUS_COLS].astype(np.float32).values
        self.continuous = torch.tensor(cont_arr, dtype=torch.float32)

        # Categoricals (torch.long for MPS embedding compatibility)
        inc_type_series = data["incoming_core_type_code"].fillna(10)
        inc_type_series = inc_type_series.where(inc_type_series >= 0, 10).clip(0, 10)
        self.inc_type = torch.tensor(
            inc_type_series.values,
            dtype=torch.long,
        )
        self.inc_zone = torch.tensor(
            data["incoming_landing_zone"].fillna(0).clip(0, 10).values,
            dtype=torch.long,
        )
        self.player_iso = torch.tensor(
            data["player_iso"].map(self.ISO_MAP).fillna(3).values,
            dtype=torch.long,
        )

        # Candidate stroke conditioning (D-10)
        cand_col = (
            "target_core_type"
            if "target_core_type" in data.columns
            else "candidate_stroke"
        )
        self.cand_stroke = torch.tensor(
            data[cand_col].fillna(0).clip(0, 9).values,
            dtype=torch.long,
        )

        # Targets (if training/eval)
        if "target_landing_x_norm" in data.columns:
            # Shift [0, 1] to zero-centered [-1, 1] (D-07)
            cx = data["target_landing_x_norm"].astype(np.float32).values * 2.0 - 1.0
            cy = data["target_landing_y_norm"].astype(np.float32).values * 2.0 - 1.0
            self.target_coords = torch.tensor(
                np.stack([cx, cy], axis=1), dtype=torch.float32
            )
            # 9-zone targets + out-of-bounds mapped to 0..9 index
            self.target_zone = torch.tensor(
                data["target_landing_zone"].clip(1, 10).values - 1,
                dtype=torch.long,
            )
        else:
            self.target_coords = None
            self.target_zone = None

    def __len__(self) -> int:
        return len(self.continuous)

    def __getitem__(self, idx: int) -> dict[str, torch.Tensor]:
        item: dict[str, torch.Tensor] = {
            "continuous": self.continuous[idx],
            "inc_type": self.inc_type[idx],
            "inc_zone": self.inc_zone[idx],
            "player_iso": self.player_iso[idx],
            "cand_stroke": self.cand_stroke[idx],
        }
        if self.target_coords is not None and self.target_zone is not None:
            item["target_coords"] = self.target_coords[idx]
            item["target_zone"] = self.target_zone[idx]
        return item


class ResidualBlock(nn.Module):
    """Pre-norm residual MLP block with SiLU activation for spatial regression (D-05)."""

    def __init__(self, hidden_dim: int = 128, dropout: float = 0.10):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(hidden_dim, hidden_dim),
            nn.LayerNorm(hidden_dim),
            nn.SiLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, hidden_dim),
            nn.LayerNorm(hidden_dim),
        )
        self.act = nn.SiLU()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.act(x + self.net(x))


class LandingMLP(nn.Module):
    """Dual-head Residual MLP predicting continuous coordinates and discrete grid logits."""

    def __init__(self, emb_dim: int = 8, hidden_dim: int = 128):
        super().__init__()
        self.emb_inc_type = nn.Embedding(11, emb_dim)  # 0..9 strokes + 10 sentinel
        self.emb_inc_zone = nn.Embedding(11, emb_dim)  # 1..10 zones + 0 sentinel
        self.emb_player_iso = nn.Embedding(4, emb_dim)  # INA, MAS, THA, OTHER
        self.emb_cand_stroke = nn.Embedding(10, emb_dim)  # candidate stroke (D-10)

        in_dim = 10 + 4 * emb_dim  # 10 + 32 = 42

        # Residual MLP Backbone (2 skip-connection blocks of 128 units with SiLU, D-05)
        self.backbone = nn.Sequential(
            nn.Linear(in_dim, hidden_dim),
            nn.LayerNorm(hidden_dim),
            nn.SiLU(),
            ResidualBlock(hidden_dim, dropout=0.10),
            ResidualBlock(hidden_dim, dropout=0.10),
        )

        self.head_coords = nn.Linear(hidden_dim, 2)  # (x, y) zero-centered in [-1, 1]
        self.head_zone = nn.Linear(hidden_dim, 10)  # discrete logits for 10 zones

    def forward(
        self,
        continuous: torch.Tensor,
        inc_type: torch.Tensor,
        inc_zone: torch.Tensor,
        player_iso: torch.Tensor,
        cand_stroke: torch.Tensor,
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        emb = torch.cat(
            [
                self.emb_inc_type(inc_type),
                self.emb_inc_zone(inc_zone),
                self.emb_player_iso(player_iso),
                self.emb_cand_stroke(cand_stroke),
            ],
            dim=-1,
        )

        x = torch.cat([continuous, emb], dim=-1)
        feat = self.backbone(x)
        coords = self.head_coords(feat)
        zone_logits = self.head_zone(feat)
        return coords, zone_logits

    def save(self, model_path: Path | str) -> None:
        p = Path(model_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        torch.save(self.state_dict(), str(p))

    def load(
        self, model_path: Path | str, device: torch.device = DEVICE
    ) -> "LandingMLP":
        state_dict = torch.load(
            str(model_path), map_location=device, weights_only=True
        )
        self.load_state_dict(state_dict)
        self.to(device)
        self.eval()
        return self


def evaluate_landing_model(
    model: LandingMLP,
    loader: DataLoader,
    device: torch.device,
    smooth_l1: nn.Module,
    ce_loss: nn.Module,
) -> dict[str, float]:
    """Evaluate LandingMLP on a validation/test DataLoader."""
    model.eval()
    total_loss = 0.0
    total_samples = 0
    total_dist_m = 0.0
    top1_hits = 0
    top2_hits = 0

    with torch.no_grad():
        scale = torch.tensor(
            [COURT_WIDTH_M / 2.0, COURT_LENGTH_M / 2.0], device=device
        )
        for batch in loader:
            cont = batch["continuous"].to(device)
            inc_t = batch["inc_type"].to(device)
            inc_z = batch["inc_zone"].to(device)
            p_iso = batch["player_iso"].to(device)
            c_st = batch["cand_stroke"].to(device)
            tgt_coords = batch["target_coords"].to(device)
            tgt_zone = batch["target_zone"].to(device)

            pred_coords, pred_logits = model(cont, inc_t, inc_z, p_iso, c_st)
            diff_m = (pred_coords - tgt_coords) * scale
            dist_m = torch.sqrt((diff_m ** 2).sum(dim=-1) + 1e-6)
            loss = dist_m.mean() + 0.5 * ce_loss(pred_logits, tgt_zone)

            bs = cont.size(0)
            total_loss += loss.item() * bs
            total_samples += bs
            total_dist_m += dist_m.sum().item()

            top2_idx = torch.topk(pred_logits, k=2, dim=1).indices
            top1_hits += (top2_idx[:, 0] == tgt_zone).sum().item()
            top2_hits += (top2_idx == tgt_zone.unsqueeze(1)).any(dim=1).sum().item()

    return {
        "loss": total_loss / max(total_samples, 1),
        "mean_dist_m": total_dist_m / max(total_samples, 1),
        "top1_zone_acc": top1_hits / max(total_samples, 1),
        "top2_zone_acc": top2_hits / max(total_samples, 1),
    }


def train_landing_model(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    epochs: int = 35,
    batch_size: int = 256,
    lr: float = 2e-3,
    weight_decay: float = 1e-4,
    checkpoint_path: Path | str = Path("models/landing_mlp.pt"),
    device: Optional[torch.device] = None,
) -> Tuple[LandingMLP, dict[str, float]]:
    """Train the Dual-Head LandingMLP and checkpoint the best validation model."""
    torch.manual_seed(42)
    np.random.seed(42)

    target_device = device if device is not None else DEVICE
    train_ds = LandingDataset(train_df, is_train=True)
    val_ds = LandingDataset(val_df, is_train=False)

    # pin_memory=False for Apple Silicon unified memory (D-23)
    train_loader = DataLoader(
        train_ds, batch_size=batch_size, shuffle=True, pin_memory=False
    )
    val_loader = DataLoader(
        val_ds, batch_size=batch_size, shuffle=False, pin_memory=False
    )

    model = LandingMLP(emb_dim=8).to(target_device)
    optimizer = torch.optim.AdamW(
        model.parameters(), lr=lr, weight_decay=weight_decay
    )
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    smooth_l1 = nn.SmoothL1Loss()
    ce_loss = nn.CrossEntropyLoss()
    scale = torch.tensor(
        [COURT_WIDTH_M / 2.0, COURT_LENGTH_M / 2.0], device=target_device
    )

    best_val_loss = float("inf")
    best_metrics: dict[str, float] = {}

    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        n_samples = 0

        for batch in train_loader:
            cont = batch["continuous"].to(target_device)
            inc_t = batch["inc_type"].to(target_device)
            inc_z = batch["inc_zone"].to(target_device)
            p_iso = batch["player_iso"].to(target_device)
            c_st = batch["cand_stroke"].to(target_device)
            tgt_coords = batch["target_coords"].to(target_device)
            tgt_zone = batch["target_zone"].to(target_device)

            optimizer.zero_grad()
            pred_coords, pred_logits = model(cont, inc_t, inc_z, p_iso, c_st)
            diff_m = (pred_coords - tgt_coords) * scale
            dist_loss = torch.sqrt((diff_m ** 2).sum(dim=-1) + 1e-6).mean()
            loss = dist_loss + 0.5 * ce_loss(pred_logits, tgt_zone)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()

            bs = cont.size(0)
            running_loss += loss.item() * bs
            n_samples += bs

        scheduler.step()
        train_loss = running_loss / max(n_samples, 1)
        val_metrics = evaluate_landing_model(
            model, val_loader, target_device, smooth_l1, ce_loss
        )

        print(
            f"Epoch {epoch:02d}/{epochs:02d} | "
            f"train_loss={train_loss:.4f} | "
            f"val_loss={val_metrics['loss']:.4f} | "
            f"val_dist={val_metrics['mean_dist_m']:.3f}m | "
            f"val_top2_zone={val_metrics['top2_zone_acc']*100:.2f}%"
        )

        if val_metrics["loss"] < best_val_loss:
            best_val_loss = val_metrics["loss"]
            best_metrics = val_metrics
            model.save(checkpoint_path)

    # Reload best checkpoint onto target device
    best_model = LandingMLP(emb_dim=8).load(checkpoint_path, device=target_device)
    return best_model, best_metrics


def main() -> None:
    """Train Dual-Head LandingMLP on processed splits and verify acceptance gate."""
    train_path = Path("data/processed/train.parquet")
    val_path = Path("data/processed/val.parquet")
    model_path = Path("models/landing_mlp.pt")

    print(f"Training LandingMLP on device: {DEVICE}")
    train_df = pd.read_parquet(train_path)
    val_df = pd.read_parquet(val_path)

    _, val_metrics = train_landing_model(
        train_df=train_df,
        val_df=val_df,
        epochs=35,
        batch_size=256,
        lr=2e-3,
        checkpoint_path=model_path,
        device=DEVICE,
    )

    print(
        f"Best Validation Metrics -> "
        f"Mean Dist Error: {val_metrics['mean_dist_m']:.3f}m | "
        f"Top-1 Zone Acc: {val_metrics['top1_zone_acc']*100:.2f}% | "
        f"Top-2 Zone Acc: {val_metrics['top2_zone_acc']*100:.2f}%"
    )
    assert val_metrics["top2_zone_acc"] >= 0.60, (
        f"Validation Top-2 zone accuracy {val_metrics['top2_zone_acc']:.4f} "
        "below 0.60 gate (D-18)"
    )
    print(f"Saved LandingMLP checkpoint to {model_path}")


if __name__ == "__main__":
    main()
