"""Spatial coordinate transformation engine for badminton court analytics.

Implements projective homography transformations converting raw camera pixel coordinates
into official BWF metric court meters (5.18m x 13.40m), canonical active-player perspective
rotation (180 deg), left-handed dominant-hand geometric mirroring, 1.0m perimeter buffering,
and discrete 9-zone target grid classification.
"""

from dataclasses import dataclass
from typing import Union
import numpy as np
import pandas as pd


# Official BWF Singles Court Dimensions (meters)
COURT_WIDTH_M: float = 5.18
COURT_LENGTH_M: float = 13.40
NET_Y_M: float = 6.70

# CoachAI Projected Coordinate Space Constants
COACHAI_DOUBLES_LEFT_X: float = 25.0
COACHAI_DOUBLES_RIGHT_X: float = 325.0
COACHAI_SINGLES_LEFT_X: float = 47.62
COACHAI_SINGLES_RIGHT_X: float = 302.38
COACHAI_NET_Y: float = 480.0
COACHAI_FAR_BASELINE_Y: float = 150.0
COACHAI_NEAR_BASELINE_Y: float = 810.0

# Conversion scale factors (meters per unit)
SCALE_X: float = 6.10 / 300.0   # ~0.02033 m / unit (from doubles line width 300 units = 6.10m)
SCALE_Y: float = 13.40 / 660.0  # ~0.02030 m / unit (from baseline length 660 units = 13.40m)


class SingularMatrixError(ValueError):
    """Raised when a homography matrix is singular or produces projection singularities."""
    pass


@dataclass(frozen=True)
class MetricPoint:
    """Represents a projected physical coordinate on the badminton court."""
    x_m: float
    y_m: float
    x_norm: float
    y_norm: float


def verify_homography_matrix(H: np.ndarray) -> bool:
    """Validates that H is a non-singular 3x3 projection matrix.

    Args:
        H: 3x3 projection matrix.

    Returns:
        True if valid and non-singular.

    Raises:
        SingularMatrixError: If H is not 3x3 or has determinant near zero.
    """
    if not isinstance(H, np.ndarray) or H.shape != (3, 3):
        raise SingularMatrixError(f"Expected 3x3 numpy array, got {getattr(H, 'shape', type(H))}")

    det = float(np.linalg.det(H))
    if abs(det) < 1e-9:
        raise SingularMatrixError(f"Singular homography matrix with determinant {det:.2e}")

    return True


def project_pixel_to_coachai(
    x_px: float, y_px: float, H: np.ndarray
) -> tuple[float, float]:
    """Transforms raw camera pixel coordinates to CoachAI projected court space.

    Args:
        x_px: Horizontal camera pixel coordinate.
        y_px: Vertical camera pixel coordinate.
        H: 3x3 homography matrix.

    Returns:
        Tuple of (X, Y) in CoachAI projected coordinate space.

    Raises:
        SingularMatrixError: If perspective divisor w is near zero (T-02-04).
    """
    p_cam = np.array([x_px, y_px, 1.0], dtype=np.float64)
    p_proj = H.dot(p_cam)

    w = float(p_proj[2])
    if abs(w) < 1e-6:
        raise SingularMatrixError(f"Projective singularity encountered: scale factor w={w:.2e}")

    return float(p_proj[0] / w), float(p_proj[1] / w)


def coachai_to_canonical_metric(
    X: float, Y: float, is_far_court: bool, is_left_handed: bool = False
) -> MetricPoint:
    """Converts CoachAI projected coordinates into standardized metric court meters.

    Applies:
    1. Active-player canonical near-court rotation (180 deg if player starts in far court) (D-05).
    2. Dominant-hand geometric mirroring if active player is left-handed (D-13).
    3. Boundary clamping within 1.0m run-off perimeter buffer (D-08).
    4. Unit normalization [0.0, 1.0] for neural network / SVG rendering (D-06).

    Args:
        X: Horizontal coordinate in CoachAI space.
        Y: Vertical coordinate in CoachAI space.
        is_far_court: True if the active player is positioned in far court (Y < 480.0).
        is_left_handed: True if the active player is left-handed.

    Returns:
        MetricPoint containing metric and normalized coordinates.
    """
    if not is_far_court:
        # Near court player (acting baseline at Y=810, hitting towards Y < 480)
        xm = (X - COACHAI_SINGLES_LEFT_X) * SCALE_X
        ym = (COACHAI_NEAR_BASELINE_Y - Y) * SCALE_Y
    else:
        # Far court player (acting baseline at Y=150, hitting towards Y > 480) -> 180 deg rotation
        xm = (COACHAI_SINGLES_RIGHT_X - X) * SCALE_X
        ym = (Y - COACHAI_FAR_BASELINE_Y) * SCALE_Y

    # Dominant-hand geometric reflection (D-13)
    if is_left_handed:
        xm = COURT_WIDTH_M - xm

    # Perimeter buffer clamping (D-08): [-1.0m, 6.18m] x [-1.0m, 14.40m]
    xm = float(np.clip(xm, -1.0, COURT_WIDTH_M + 1.0))
    ym = float(np.clip(ym, -1.0, COURT_LENGTH_M + 1.0))

    # Unit normalized coordinates [0.0, 1.0]
    x_norm = float(np.clip(xm / COURT_WIDTH_M, 0.0, 1.0))
    y_norm = float(np.clip(ym / COURT_LENGTH_M, 0.0, 1.0))

    return MetricPoint(x_m=xm, y_m=ym, x_norm=x_norm, y_norm=y_norm)


def discretize_landing_zone(
    xm: float, ym: float, is_left_handed: bool = False
) -> int:
    """Discretizes metric landing coordinate on opponent's half into Zones 1-9 (or 10 for out).

    Opponent half-court: y in [6.70m, 13.40m], x in [0.0m, 5.18m].
    Zones:
      Forecourt: y in [6.70, 8.933)  -> 1 (Left), 2 (Center), 3 (Right)
      Midcourt:  y in [8.933, 11.167) -> 4 (Left), 5 (Center), 6 (Right)
      Rearcourt: y in [11.167, 13.40] -> 7 (Left), 8 (Center), 9 (Right)
      Out-of-bounds -> 10

    Column mirroring for left-handed players swaps 1<->3, 4<->6, 7<->9 (D-13).

    Args:
        xm: Physical metric landing X coordinate (meters).
        ym: Physical metric landing Y coordinate (meters).
        is_left_handed: True if the active player is left-handed.

    Returns:
        Integer zone ID in range [1, 10].
    """
    # Check out-of-bounds
    if xm < 0.0 or xm > COURT_WIDTH_M or ym < NET_Y_M or ym > COURT_LENGTH_M:
        return 10

    # Determine depth row
    if ym < 8.9333:
        row = 0  # Forecourt
    elif ym < 11.1667:
        row = 1  # Midcourt
    else:
        row = 2  # Rearcourt

    # Determine horizontal column
    col_width = COURT_WIDTH_M / 3.0  # ~1.7267 m
    if xm < col_width:
        col = 0  # Left
    elif xm < col_width * 2.0:
        col = 1  # Center
    else:
        col = 2  # Right

    # Mirror column for left-handed player (D-13)
    if is_left_handed:
        col = 2 - col

    zone_map = [
        [1, 2, 3],  # Forecourt: FL, FC, FR
        [4, 5, 6],  # Midcourt:  ML, MC, MR
        [7, 8, 9],  # Rearcourt: RL, RC, RR
    ]
    return int(zone_map[row][col])


def project_stroke_coordinates(
    row: Union[pd.Series, dict], H: np.ndarray, is_left_handed: bool
) -> dict:
    """Projects all stroke spatial points (player, opponent, landing) to canonical metric space.

    Args:
        row: Series or dict containing raw coordinate columns:
             'player_location_x', 'player_location_y',
             'opponent_location_x', 'opponent_location_y',
             'landing_x', 'landing_y'.
        H: 3x3 homography projection matrix.
        is_left_handed: Whether the acting player is left-handed.

    Returns:
        Dict of standardized metric coordinates, normalized coordinates, and landing zone.
    """
    verify_homography_matrix(H)

    # 1. Project player location to CoachAI space to determine active court half
    pl_px_x = float(row["player_location_x"])
    pl_px_y = float(row["player_location_y"])
    pl_cai_x, pl_cai_y = project_pixel_to_coachai(pl_px_x, pl_px_y, H)

    # Active player is in far court if projected Y is above net line (Y < 480.0)
    is_far_court = pl_cai_y < COACHAI_NET_Y

    # 2. Project opponent location
    opp_px_x = float(row["opponent_location_x"])
    opp_px_y = float(row["opponent_location_y"])
    opp_cai_x, opp_cai_y = project_pixel_to_coachai(opp_px_x, opp_px_y, H)

    # 3. Project landing location
    lnd_px_x = float(row["landing_x"])
    lnd_px_y = float(row["landing_y"])
    lnd_cai_x, lnd_cai_y = project_pixel_to_coachai(lnd_px_x, lnd_px_y, H)

    # Transform all three coordinates using identical rigid perspective rotation
    pt_player = coachai_to_canonical_metric(pl_cai_x, pl_cai_y, is_far_court, is_left_handed)
    pt_opp = coachai_to_canonical_metric(opp_cai_x, opp_cai_y, is_far_court, is_left_handed)
    pt_lnd = coachai_to_canonical_metric(lnd_cai_x, lnd_cai_y, is_far_court, is_left_handed)

    landing_zone = discretize_landing_zone(pt_lnd.x_m, pt_lnd.y_m, is_left_handed=is_left_handed)

    return {
        "player_x_m": pt_player.x_m,
        "player_y_m": pt_player.y_m,
        "player_x_norm": pt_player.x_norm,
        "player_y_norm": pt_player.y_norm,
        "opponent_x_m": pt_opp.x_m,
        "opponent_y_m": pt_opp.y_m,
        "opponent_x_norm": pt_opp.x_norm,
        "opponent_y_norm": pt_opp.y_norm,
        "landing_x_m": pt_lnd.x_m,
        "landing_y_m": pt_lnd.y_m,
        "landing_x_norm": pt_lnd.x_norm,
        "landing_y_norm": pt_lnd.y_norm,
        "landing_zone": landing_zone,
        "is_mirrored_handedness": int(is_left_handed),
    }
