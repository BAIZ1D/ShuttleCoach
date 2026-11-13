"""Tactical Policy Engine with Multilingual Coaching Matrix and Court Snapping."""

from typing import Tuple

import numpy as np
import pandas as pd
import torch

from src.data.cleaner import CORE_CLASSES
from src.data.homography import COURT_LENGTH_M, COURT_WIDTH_M, discretize_landing_zone
from src.models.landing import LandingMLP
from src.models.schema import (
    MAX_LEGAL_X,
    MAX_LEGAL_Y,
    MIN_LEGAL_X,
    MIN_LEGAL_Y,
    CandidateRecommendation,
    TacticalQuery,
    TacticalRecommendation,
)
from src.models.stroke import TacticalStrokeClassifier
from src.models.win_prob import RallyWinProbabilityEstimator

MARGIN_THRESHOLD: float = 0.20  # 20cm from line triggers aggressive margin warning


def snap_to_legal_court(xm: float, ym: float) -> Tuple[float, float, bool]:
    """Snap continuous coordinate to legal singles court boundary and annotate margin warning."""
    if not np.isfinite(xm) or not np.isfinite(ym):
        return 2.59, 10.05, True

    snapped_x = float(np.clip(xm, MIN_LEGAL_X, MAX_LEGAL_X))
    snapped_y = float(np.clip(ym, MIN_LEGAL_Y, MAX_LEGAL_Y))

    near_sideline = (snapped_x <= MIN_LEGAL_X + MARGIN_THRESHOLD) or (
        snapped_x >= MAX_LEGAL_X - MARGIN_THRESHOLD
    )
    near_baseline = (snapped_y >= MAX_LEGAL_Y - MARGIN_THRESHOLD) or (
        snapped_y <= MIN_LEGAL_Y + MARGIN_THRESHOLD
    )
    has_margin_warning = bool(
        near_sideline or near_baseline or (snapped_x != xm) or (snapped_y != ym)
    )

    return snapped_x, snapped_y, has_margin_warning


# Deterministic localized youth coaching matrix for all 10 core strokes (D-11, D-12)
TACTICAL_COACHING_MATRIX: dict[int, dict[str, str]] = {
    0: {  # smash
        "en": "Opponent out of position — drive steep smash down the tramline away from opponent's reach.",
        "id": "Lawan kehilangan posisi tengah — lancarkan smash tajam lurus menyusur garis samping.",
        "ms": "Lawan hilang posisi tengah — lepaskan smash tajam lurus ke garisan tepi.",
        "th": "คู่ต่อสู้อยู่ผิดตำแหน่ง — ตบลูกกดลงเส้นข้างให้เร็วและชันเพื่อทำแต้มเด็ดขาด",
    },
    1: {  # drop
        "en": "Opponent trapped in rearcourt — execute tight sliced drop to exploit open front corners.",
        "id": "Lawan tertinggal di area belakang — lepaskan drop shot tipis ke sudut depan yang kosong.",
        "ms": "Lawan terperangkap di gelanggang belakang — laksanakan pukulan junam ke penjuru hadapan.",
        "th": "คู่ต่อสู้อยู่แดนหลัง — เล่นลูกหยอดคมๆ เข้ามุมหน้าเพื่อตัดกำลัง",
    },
    2: {  # clear
        "en": "Defensive recovery needed — push high, deep clear to baseline to reset your court positioning.",
        "id": "Pemulihan posisi bertahan — dorong lob tinggi ke garis belakang untuk mengambil kembali posisi T.",
        "ms": "Pemulihan pertahanan — tolak lob tinggi ke garisan belakang untuk kembali ke posisi T.",
        "th": "กู้คืนจังหวะเกมรับ — โด่งลูกสูงลึกถึงเส้นหลังเพื่อรีเซ็ตตำแหน่งยืนกลางคอร์ท",
    },
    3: {  # drive
        "en": "Flat exchange — accelerate shuttle flat across tape to seize attacking initiative.",
        "id": "Adu drive cepat — percepat laju kok mendatar di atas bibir net untuk merebut inisiatif serang.",
        "ms": "Pertarungan mendatar — lajukan bulu tangkis laju di atas jaring untuk rebut inisiatif serangan.",
        "th": "ตีลูกดาดเร็ว — ดันลูกเลียดข้ามเน็ตเพื่อแย่งจังหวะบุก",
    },
    4: {  # net shot
        "en": "Hairpin net exchange — tumble shuttle close to tape to force opponent into lifting.",
        "id": "Adu net tipis — putar kok dekat bibir net untuk memaksa lawan mengangkat bola.",
        "ms": "Pertarungan jaring — putar bulu tangkis rapat jaring untuk paksa lawan angkat bola.",
        "th": "เล่นหน้าเน็ตประชิด — หยอดลูกให้ติดเน็ตเพื่อบีบให้คู่ต่อสู้ต้องโยนสูง",
    },
    5: {  # lob
        "en": "Under pressure at the tape — lift high and deep to far baseline corner to escape frontcourt trap.",
        "id": "Tertekan di area net — angkat kok tinggi dan jauh ke sudut belakang untuk keluar dari jebakan.",
        "ms": "Tertekan di jaring — angkat tinggi dan jauh ke penjuru gelanggang belakang.",
        "th": "ตกเป็นฝ่ายเสียเปรียบหน้าเน็ต — โยนลูกสูงลึกไปมุมหลังเพื่อแก้สถานการณ์",
    },
    6: {  # push/rush
        "en": "Fast midcourt transition — push flat shuttle into opponent's hip pocket to cramp return.",
        "id": "Transisi cepat lapangan tengah — dorong kok mendatar ke arah pinggang lawan.",
        "ms": "Transisi pantas gelanggang tengah — tolak bulu tangkis mendatar ke arah pinggang lawan.",
        "th": "เปลี่ยนเกมแดนกลางรวดเร็ว — ดันลูกเลียดเข้าลำตัวคู่ต่อสู้เพื่อจำกัดวงสวิง",
    },
    7: {  # defensive shot
        "en": "Heavy opponent smash incoming — soft block into open frontcourt to redirect attack momentum.",
        "id": "Menghadapi smash keras — tahan kok pelan ke area depan yang kosong untuk mematikan momentum lawan.",
        "ms": "Hadapi smash kencang — hadang lembut ke gelanggang hadapan untuk matikan momentum.",
        "th": "รับลูกตบหนักหน่วง — วางบล็อกเบาๆ ลงหน้าเน็ตเพื่อเปลี่ยนจังหวะการบุก",
    },
    8: {  # short service
        "en": "Low service initiation — skim shuttle tightly over the tape aiming for the T-junction line.",
        "id": "Servis pendek akurat — arahkan kok tipis di atas bibir net tepat ke perempatan garis T.",
        "ms": "Servis pendek — lepaskan bulu tangkis rapat jaring menuju garisan persimpangan T.",
        "th": "เสิร์ฟสั้นชิดเน็ต — เล็งลูกเฉียดขอบเน็ตลงเส้นตัวทีเพื่อชิงความได้เปรียบ",
    },
    9: {  # long service
        "en": "High flick service — drive deep to back boundary to surprise aggressive receiver stance.",
        "id": "Servis flick tinggi — lambungkan kok jauh ke garis belakang untuk mengejutkan lawan yang maju.",
        "ms": "Servis tinggi mengejut — tolak jauh ke garisan belakang untuk perdaya lawan yang agresif.",
        "th": "เสิร์ฟสะบัดสูง — ส่งลูกโด่งลึกถึงเส้นหลังเพื่อทำลายจังหวะคู่ต่อสู้ที่ดักหน้า",
    },
}

_REGIONAL_BOOSTS: dict[str, dict[int, float]] = {
    "INA": {4: 1.15, 1: 1.10},  # net shot, drop
    "MAS": {0: 1.15, 3: 1.10},  # smash, drive
    "THA": {2: 1.12, 5: 1.12},  # clear, lob
}


class TacticalPolicyEngine:
    """Orchestrates candidate filtering, stroke-conditioned trajectories, regional priors, and coaching cues."""

    def __init__(
        self,
        stroke_classifier: TacticalStrokeClassifier,
        landing_model: LandingMLP,
        win_estimator: RallyWinProbabilityEstimator,
    ) -> None:
        self.stroke_classifier = stroke_classifier
        self.landing_model = landing_model
        self.win_estimator = win_estimator

    @staticmethod
    def _build_state_dict(query: TacticalQuery, player_iso: str) -> dict:
        inc_x = (
            query.incoming_landing_x_m
            if query.incoming_landing_x_m is not None
            else query.player_x_m
        )
        inc_y = (
            query.incoming_landing_y_m
            if query.incoming_landing_y_m is not None
            else query.player_y_m
        )
        inc_code = (
            10
            if query.incoming_core_type_code < 0
            else int(np.clip(query.incoming_core_type_code, 0, 10))
        )
        return {
            "player_x_m": query.player_x_m,
            "player_y_m": query.player_y_m,
            "player_x_norm": query.player_x_m / COURT_WIDTH_M,
            "player_y_norm": query.player_y_m / COURT_LENGTH_M,
            "opponent_x_m": query.opponent_x_m,
            "opponent_y_m": query.opponent_y_m,
            "opponent_x_norm": query.opponent_x_m / COURT_WIDTH_M,
            "opponent_y_norm": query.opponent_y_m / COURT_LENGTH_M,
            "incoming_core_type_code": inc_code,
            "incoming_landing_x_m": inc_x,
            "incoming_landing_y_m": inc_y,
            "incoming_landing_x_norm": inc_x / COURT_WIDTH_M,
            "incoming_landing_y_norm": inc_y / COURT_LENGTH_M,
            "incoming_landing_zone": query.incoming_landing_zone,
            "acting_score": query.acting_score,
            "opponent_score": query.opponent_score,
            "ball_round": query.ball_round,
            "player_iso": player_iso,
            "opponent_iso": "OTHER",
        }

    def recommend(self, query: TacticalQuery) -> TacticalRecommendation:
        """Generate hydrated Top-3 tactical recommendations for the given court state."""
        active_iso = query.persona if query.persona != "Neutral" else "OTHER"
        state_dict = self._build_state_dict(query, active_iso)
        df_state = pd.DataFrame([state_dict])

        # 1. Predict stroke probabilities and compute Neutral baseline for differential badge
        stroke_probs = self.stroke_classifier.predict_proba(df_state)[0]
        if query.persona in _REGIONAL_BOOSTS:
            neutral_df = pd.DataFrame([self._build_state_dict(query, "OTHER")])
            baseline_probs = self.stroke_classifier.predict_proba(neutral_df)[0]
        else:
            baseline_probs = stroke_probs

        # 2. Apply regional tactical prior shift (D-14)
        adjusted_probs = stroke_probs.copy()
        for stroke_idx, multiplier in _REGIONAL_BOOSTS.get(query.persona, {}).items():
            adjusted_probs[stroke_idx] *= multiplier
        prob_sum = float(np.sum(adjusted_probs))
        adjusted_probs = adjusted_probs / (prob_sum if prob_sum > 0.0 else 1.0)

        # 3. Extract Top-3 plausible candidates (D-09)
        top3_indices = np.argsort(adjusted_probs)[-3:][::-1].tolist()

        # 4. Detect defensive pressure (D-12)
        is_defensive = query.incoming_core_type_code in {0, 6} or (
            query.player_y_m < 1.5
        )

        device = next(self.landing_model.parameters()).device
        self.landing_model.eval()

        cont = torch.tensor(
            [
                [
                    state_dict["player_x_norm"],
                    state_dict["player_y_norm"],
                    state_dict["opponent_x_norm"],
                    state_dict["opponent_y_norm"],
                    state_dict["incoming_landing_x_norm"],
                    state_dict["incoming_landing_y_norm"],
                    state_dict["acting_score"] / 30.0,
                    state_dict["opponent_score"] / 30.0,
                    (state_dict["acting_score"] - state_dict["opponent_score"]) / 30.0,
                    min(float(state_dict["ball_round"]), 20.0) / 20.0,
                ]
            ],
            dtype=torch.float32,
            device=device,
        )
        raw_inc_type = state_dict["incoming_core_type_code"]
        safe_inc_type = 10 if raw_inc_type < 0 else int(np.clip(raw_inc_type, 0, 10))
        inc_t = torch.tensor(
            [safe_inc_type],
            dtype=torch.long,
            device=device,
        )
        inc_z = torch.tensor(
            [int(np.clip(state_dict["incoming_landing_zone"], 0, 10))],
            dtype=torch.long,
            device=device,
        )
        p_iso = torch.tensor(
            [TacticalStrokeClassifier.ISO_MAP.get(state_dict["player_iso"], 3)],
            dtype=torch.long,
            device=device,
        )

        # 5. Hydrate each candidate stroke
        candidates: list[CandidateRecommendation] = []
        for rank, stroke_code in enumerate(top3_indices, start=1):
            stroke_name = CORE_CLASSES[stroke_code]
            c_st = torch.tensor([stroke_code], dtype=torch.long, device=device)

            with torch.no_grad():
                coords_pred, _ = self.landing_model(cont, inc_t, inc_z, p_iso, c_st)
                norm_x = (coords_pred[0, 0].item() + 1.0) / 2.0
                norm_y = (coords_pred[0, 1].item() + 1.0) / 2.0
                raw_xm = norm_x * COURT_WIDTH_M
                raw_ym = norm_y * COURT_LENGTH_M

            safe_xm, safe_ym, has_margin = snap_to_legal_court(raw_xm, raw_ym)
            zone_id = discretize_landing_zone(safe_xm, safe_ym)

            df_cand = df_state.copy()
            df_cand["candidate_stroke"] = stroke_code
            df_cand["candidate_landing_x_m"] = safe_xm
            df_cand["candidate_landing_y_m"] = safe_ym
            df_cand["candidate_landing_zone"] = zone_id
            win_p = float(self.win_estimator.predict(df_cand)[0])
            if not np.isfinite(win_p):
                win_p = 0.5
            win_p = float(np.clip(win_p, 0.0, 1.0))

            cues = TACTICAL_COACHING_MATRIX.get(
                stroke_code, TACTICAL_COACHING_MATRIX[1]
            )

            candidates.append(
                CandidateRecommendation(
                    rank=rank,
                    stroke_code=stroke_code,
                    stroke_name=stroke_name,
                    classifier_prob=float(np.clip(adjusted_probs[stroke_code], 0.0, 1.0)),
                    win_prob=win_p,
                    landing_x_m=round(safe_xm, 2),
                    landing_y_m=round(safe_ym, 2),
                    landing_x_norm=round(safe_xm / COURT_WIDTH_M, 3),
                    landing_y_norm=round(safe_ym / COURT_LENGTH_M, 3),
                    landing_zone=zone_id,
                    has_margin_warning=has_margin,
                    is_defensive_recovery=is_defensive and (stroke_code in {2, 5, 7}),
                    tactical_cue=cues,
                )
            )

        # 6. Re-sort by win_prob while preserving Top-3 elite plausibility (D-09)
        candidates = sorted(candidates, key=lambda c: c.win_prob, reverse=True)
        for idx, c in enumerate(candidates, start=1):
            c.rank = idx

        # 7. Statistical differential delta badge (D-15, D-16)
        diff_badge: str | None = None
        if query.persona in _REGIONAL_BOOSTS:
            primary_code = candidates[0].stroke_code
            base_p = float(baseline_probs[primary_code])
            pers_p = float(adjusted_probs[primary_code])
            delta_pct = round((pers_p - base_p) * 100.0, 1)
            sign = "+" if delta_pct >= 0 else ""
            delta_str = (
                f"{int(delta_pct)}"
                if delta_pct == int(delta_pct)
                else f"{delta_pct:.1f}"
            )
            diff_badge = (
                f"{sign}{delta_str}% {candidates[0].stroke_name.title()} "
                f"Likelihood under {query.persona} Tactical DNA"
            )

        return TacticalRecommendation(
            primary=candidates[0],
            alternatives=candidates[1:3],
            active_persona=query.persona,
            differential_badge=diff_badge,
        )
