import {
  CORE_CLASSES,
  COURT_BOUNDS,
  REGIONAL_BOOSTS,
  TACTICAL_COACHING_MATRIX,
  T_POINTS,
} from '../config/policyConfig';
import { formatDifferentialBadge } from '../i18n/translations';
import type {
  CandidateRecommendation,
  DifferentialMeta,
  ITacticalPredictor,
  Persona,
  TacticalQuery,
  TacticalRecommendation,
} from '../types/tactical';
import {
  COURT,
  discretizeZone,
  snapToLegalCourt,
} from '../utils/courtGeometry';

interface ScoredStroke {
  code: number;
  score: number;
  winProb: number;
  rawX: number;
  rawY: number;
}

const PERSONA_DIFFERENTIAL_META: Record<
  Exclude<Persona, 'Neutral'>,
  DifferentialMeta
> = {
  INA: { delta_pct: 15, stroke_code: 4, persona: 'INA' },
  MAS: { delta_pct: 15, stroke_code: 0, persona: 'MAS' },
  THA: { delta_pct: 12, stroke_code: 2, persona: 'THA' },
};

function sanitizeCoord(val: number | null | undefined, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function isNearMargin(xM: number, yM: number): boolean {
  const t = COURT_BOUNDS.MARGIN_THRESHOLD;
  return (
    xM <= COURT_BOUNDS.MIN_LEGAL_X + t ||
    xM >= COURT_BOUNDS.MAX_LEGAL_X - t ||
    yM <= COURT_BOUNDS.MIN_LEGAL_Y + t ||
    yM >= COURT_BOUNDS.MAX_LEGAL_Y - t
  );
}

function computeTargetCoords(
  code: number,
  playerX: number,
  opponentX: number,
  opponentY: number
): { rawX: number; rawY: number } {
  const awayFromOppX =
    opponentX >= COURT.widthM / 2 ? 0.28 : COURT.widthM - 0.28;
  const crossCourtX =
    playerX >= COURT.widthM / 2 ? 0.35 : COURT.widthM - 0.35;
  const centerX = T_POINTS.OPPONENT_T_X_M;

  switch (code) {
    case 0: // smash
      return { rawX: awayFromOppX, rawY: 9.6 };
    case 1: // drop
      return {
        rawX: opponentY > 10.5 ? awayFromOppX : crossCourtX,
        rawY: 7.45,
      };
    case 2: // clear
      return { rawX: awayFromOppX, rawY: 13.05 };
    case 3: // drive
      return { rawX: awayFromOppX, rawY: 10.2 };
    case 4: // net shot
      return { rawX: awayFromOppX, rawY: 7.1 };
    case 5: // lob
      return { rawX: crossCourtX, rawY: 12.95 };
    case 6: // push/rush
      return { rawX: opponentX, rawY: 9.8 };
    case 7: // defensive shot
      return { rawX: awayFromOppX, rawY: 7.35 };
    case 8: // short service
      return {
        rawX: playerX >= centerX ? centerX - 0.15 : centerX + 0.15,
        rawY: 8.65,
      };
    case 9: // long service
      return { rawX: centerX, rawY: 13.0 };
    default:
      return { rawX: centerX, rawY: T_POINTS.OPPONENT_T_Y_M };
  }
}

export class MockTacticalPredictor implements ITacticalPredictor {
  async predict(query: TacticalQuery): Promise<TacticalRecommendation> {
    const playerX = sanitizeCoord(query.player_x_m, T_POINTS.PLAYER_T_X_M);
    const playerY = sanitizeCoord(query.player_y_m, T_POINTS.PLAYER_T_Y_M);
    const opponentX = sanitizeCoord(query.opponent_x_m, T_POINTS.OPPONENT_T_X_M);
    const opponentY = sanitizeCoord(query.opponent_y_m, T_POINTS.OPPONENT_T_Y_M);
    const ballRound =
      Number.isFinite(query.ball_round) && query.ball_round >= 1
        ? Math.round(query.ball_round)
        : 3;
    const incomingCode = Number.isFinite(query.incoming_core_type_code)
      ? Math.round(query.incoming_core_type_code)
      : 2;
    const persona: Persona = query.persona ?? 'Neutral';

    const scores = new Map<number, number>();
    for (let code = 0; code <= 9; code += 1) {
      scores.set(code, 0.25);
    }

    const playerNearNet = playerY >= 4.2;
    const playerDeep = playerY <= 2.2;
    const opponentDeep = opponentY >= 10.6;
    const opponentNearNet = opponentY <= 8.8;
    const opponentOffCenter = Math.abs(opponentX - T_POINTS.OPPONENT_T_X_M) >= 0.85;
    const underSmash = incomingCode === 0;
    const isServe = ballRound === 1 || incomingCode === 10;

    let baseWinProb = 0.56;

    if (isServe) {
      scores.set(8, 3.2); // short service
      scores.set(9, 2.5); // long service
      scores.set(4, 0.4);
      baseWinProb = 0.55;
    } else {
      // Suppress service strokes during open rally
      scores.set(8, 0.05);
      scores.set(9, 0.05);

      if (underSmash || playerDeep) {
        scores.set(7, (scores.get(7) ?? 0) + 1.85); // defensive shot
        scores.set(2, (scores.get(2) ?? 0) + 1.65); // clear
        scores.set(5, (scores.get(5) ?? 0) + 1.15); // lob
        baseWinProb = underSmash ? 0.39 : 0.48;
      }

      if (opponentDeep) {
        scores.set(1, (scores.get(1) ?? 0) + 1.6); // drop
        scores.set(4, (scores.get(4) ?? 0) + (playerNearNet ? 1.75 : 1.0)); // net shot
        scores.set(6, (scores.get(6) ?? 0) + 0.9); // push/rush
        baseWinProb = Math.max(baseWinProb, 0.64);
      }

      if (playerNearNet && opponentNearNet) {
        scores.set(4, (scores.get(4) ?? 0) + 1.65); // net shot
        scores.set(5, (scores.get(5) ?? 0) + 1.35); // lob
        scores.set(6, (scores.get(6) ?? 0) + 1.25); // push/rush
        baseWinProb = Math.max(baseWinProb, 0.57);
      }

      if (opponentOffCenter || (!playerDeep && !opponentDeep)) {
        scores.set(0, (scores.get(0) ?? 0) + (playerY >= 2.0 ? 1.55 : 0.8)); // smash
        scores.set(3, (scores.get(3) ?? 0) + 1.35); // drive
        scores.set(1, (scores.get(1) ?? 0) + 1.15); // drop
        if (opponentOffCenter) {
          baseWinProb = Math.max(baseWinProb, 0.66);
        }
      }
    }

    // Apply regional boosts from policy_config.json
    const personaBoosts =
      persona !== 'Neutral' ? (REGIONAL_BOOSTS[persona] ?? {}) : {};
    for (const [codeKey, mult] of Object.entries(personaBoosts)) {
      const codeNum = Number(codeKey);
      const current = scores.get(codeNum);
      if (current !== undefined) {
        scores.set(codeNum, current * mult);
      }
    }

    const candidates: ScoredStroke[] = Array.from(scores.entries())
      .map(([code, score], idx) => {
        const { rawX, rawY } = computeTargetCoords(
          code,
          playerX,
          opponentX,
          opponentY
        );
        const rankPenalty = idx * 0.01;
        const winProb = clamp01(
          baseWinProb + (score > 1.8 ? 0.04 : 0) - rankPenalty
        );
        return { code, score, winProb, rawX, rawY };
      })
      .sort((a, b) => b.score - a.score || a.code - b.code)
      .slice(0, 3);

    const maxScore = candidates[0]?.score ?? 1;
    const expScores = candidates.map((c) => Math.exp(c.score - maxScore));
    const sumExp = expScores.reduce((acc, v) => acc + v, 0) || 1;

    const built: CandidateRecommendation[] = candidates.map((c, index) => {
      const snapped = snapToLegalCourt(c.rawX, c.rawY);
      const zone = discretizeZone(snapped.xM, snapped.yM);
      const winProb = Number(
        clamp01(c.winProb - index * 0.05).toFixed(2)
      );
      const isDefensive =
        winProb < 0.45 || c.code === 2 || c.code === 5 || c.code === 7;

      return {
        rank: index + 1,
        stroke_code: c.code,
        stroke_name: CORE_CLASSES[String(c.code)] ?? 'clear',
        classifier_prob: Number((expScores[index] / sumExp).toFixed(3)),
        win_prob: winProb,
        landing_x_m: Number(snapped.xM.toFixed(2)),
        landing_y_m: Number(snapped.yM.toFixed(2)),
        landing_x_norm: Number((snapped.xM / COURT.widthM).toFixed(4)),
        landing_y_norm: Number((snapped.yM / COURT.lengthM).toFixed(4)),
        landing_zone: zone,
        has_margin_warning: isNearMargin(snapped.xM, snapped.yM),
        is_defensive_recovery: isDefensive,
        tactical_cue: TACTICAL_COACHING_MATRIX[String(c.code)] ?? {
          en: 'Reset to center T-point.',
          id: 'Kembali ke posisi T tengah.',
          ms: 'Kembali ke posisi T tengah.',
          th: 'กลับมายืนคุมตำแหน่งตัวทีกลางคอร์ท',
        },
      };
    });

    const differentialMeta: DifferentialMeta | null =
      persona === 'Neutral' ? null : PERSONA_DIFFERENTIAL_META[persona];

    return {
      primary: built[0],
      alternatives: built.slice(1),
      active_persona: persona,
      differential_badge: differentialMeta
        ? formatDifferentialBadge(differentialMeta, 'en')
        : null,
      differential_meta: differentialMeta,
    };
  }
}

export const mockPredictor = new MockTacticalPredictor();
