import {
  CORE_CLASSES,
  COURT_BOUNDS,
  REGIONAL_BOOSTS,
  TACTICAL_COACHING_MATRIX,
  T_POINTS,
} from '../config/policyConfig';
import type {
  CandidateRecommendation,
  Persona,
  TacticalQuery,
  TacticalRecommendation,
} from '../types/tactical';
import { COURT, ENVELOPE } from '../utils/courtGeometry';

const ISO_MAP: Record<Persona | 'OTHER', number> = {
  INA: 0,
  MAS: 1,
  THA: 2,
  Neutral: 3,
  OTHER: 3,
};

const VALID_PERSONAS: ReadonlySet<Persona> = new Set([
  'INA',
  'MAS',
  'THA',
  'Neutral',
]);

const DEFAULT_BALL_ROUND = 3;
const DEFAULT_INCOMING_STROKE = 2;

export interface SanitizedQuery {
  player_x_m: number;
  player_y_m: number;
  opponent_x_m: number;
  opponent_y_m: number;
  incoming_core_type_code: number;
  incoming_landing_x_m: number;
  incoming_landing_y_m: number;
  incoming_landing_zone: number;
  acting_score: number;
  opponent_score: number;
  ball_round: number;
  persona: Persona;
  is_serve: 0 | 1;
}

export interface LandingCategoricals {
  inc_type: BigInt64Array;
  inc_zone: BigInt64Array;
  player_iso: BigInt64Array;
  cand_stroke: BigInt64Array;
}

export interface SnappedLanding {
  xM: number;
  yM: number;
  hasMarginWarning: boolean;
}

export interface CandidateInferenceInput {
  strokeCode: number;
  classifierProb: number;
  safeXm: number;
  safeYm: number;
  zoneId: number;
  hasMarginWarning: boolean;
  winProb: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function finiteOr(value: number | null | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampInt(
  value: number | null | undefined,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.round(clamp(value, min, max));
}

function toTitleCase(text: string): string {
  return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * ASVS V5 input sanitization: clamps coordinates, scores (0..30), ball_round (>=1),
 * and categorical codes while replacing NaN/Infinity with safe T-point defaults.
 */
export function sanitizeQuery(query: TacticalQuery): SanitizedQuery {
  const nearMaxY = Number((COURT.netYM - 0.1).toFixed(2)); // 6.60m
  const playerX = clamp(
    finiteOr(query.player_x_m, T_POINTS.PLAYER_T_X_M),
    ENVELOPE.minX,
    ENVELOPE.maxX
  );
  const playerY = clamp(
    finiteOr(query.player_y_m, T_POINTS.PLAYER_T_Y_M),
    ENVELOPE.minY,
    nearMaxY
  );
  const opponentX = clamp(
    finiteOr(query.opponent_x_m, T_POINTS.OPPONENT_T_X_M),
    ENVELOPE.minX,
    ENVELOPE.maxX
  );
  const opponentY = clamp(
    finiteOr(query.opponent_y_m, T_POINTS.OPPONENT_T_Y_M),
    COURT_BOUNDS.MIN_LEGAL_Y,
    ENVELOPE.maxY
  );

  const actingScore = clampInt(query.acting_score, 0, 30, 0);
  const opponentScore = clampInt(query.opponent_score, 0, 30, 0);

  const ballRound = Number.isFinite(query.ball_round)
    ? Math.max(1, Math.round(query.ball_round))
    : DEFAULT_BALL_ROUND;
  const isServe: 0 | 1 = ballRound === 1 ? 1 : 0;

  const rawIncCode = query.incoming_core_type_code;
  const sanitizedIncCode =
    typeof rawIncCode === 'number' && Number.isFinite(rawIncCode)
      ? rawIncCode < 0
        ? 10
        : clampInt(rawIncCode, 0, 10, DEFAULT_INCOMING_STROKE)
      : DEFAULT_INCOMING_STROKE;

  const incX = isServe
    ? playerX
    : clamp(
        finiteOr(query.incoming_landing_x_m, playerX),
        ENVELOPE.minX,
        ENVELOPE.maxX
      );
  const incY = isServe
    ? playerY
    : clamp(
        finiteOr(query.incoming_landing_y_m, playerY),
        ENVELOPE.minY,
        ENVELOPE.maxY
      );

  const incCode = isServe ? 10 : sanitizedIncCode;
  const incZone = isServe
    ? 0
    : clampInt(query.incoming_landing_zone, 0, 10, 0);

  const persona: Persona = VALID_PERSONAS.has(query.persona)
    ? query.persona
    : 'Neutral';

  return {
    player_x_m: playerX,
    player_y_m: playerY,
    opponent_x_m: opponentX,
    opponent_y_m: opponentY,
    incoming_core_type_code: incCode,
    incoming_landing_x_m: incX,
    incoming_landing_y_m: incY,
    incoming_landing_zone: incZone,
    acting_score: actingScore,
    opponent_score: opponentScore,
    ball_round: ballRound,
    persona,
    is_serve: isServe,
  };
}

/**
 * Builds Float32Array(17) for `stroke_classifier.onnx` matching `src/models/stroke.py`.
 */
export function buildStrokeFeatures(
  query: SanitizedQuery,
  overridePlayerIso?: number
): Float32Array {
  const scoreDiff = query.acting_score - query.opponent_score;
  const isGamePoint =
    query.acting_score >= 20 || query.opponent_score >= 20 ? 1 : 0;
  const clutchScore = isGamePoint * (1.0 / (1.0 + Math.abs(scoreDiff)));
  const playerIso =
    overridePlayerIso !== undefined
      ? clampInt(overridePlayerIso, 0, 3, 3)
      : (ISO_MAP[query.persona] ?? 3);

  const out = new Float32Array(17);
  out[0] = query.player_x_m;
  out[1] = query.player_y_m;
  out[2] = query.opponent_x_m;
  out[3] = query.opponent_y_m;
  out[4] = query.incoming_core_type_code;
  out[5] = query.incoming_landing_x_m;
  out[6] = query.incoming_landing_y_m;
  out[7] = query.incoming_landing_zone;
  out[8] = query.is_serve;
  out[9] = query.acting_score;
  out[10] = query.opponent_score;
  out[11] = scoreDiff;
  out[12] = isGamePoint;
  out[13] = clutchScore;
  out[14] = query.ball_round;
  out[15] = playerIso;
  out[16] = 3; // opponent_iso_code = OTHER
  return out;
}

/**
 * Builds Float32Array(10) continuous input for `landing_mlp.onnx` matching `policy.py:203-218`.
 */
export function buildLandingContinuous(query: SanitizedQuery): Float32Array {
  const out = new Float32Array(10);
  out[0] = query.player_x_m / COURT.widthM;
  out[1] = query.player_y_m / COURT.lengthM;
  out[2] = query.opponent_x_m / COURT.widthM;
  out[3] = query.opponent_y_m / COURT.lengthM;
  out[4] = query.incoming_landing_x_m / COURT.widthM;
  out[5] = query.incoming_landing_y_m / COURT.lengthM;
  out[6] = query.acting_score / 30.0;
  out[7] = query.opponent_score / 30.0;
  out[8] = (query.acting_score - query.opponent_score) / 30.0;
  out[9] = Math.min(query.ball_round, 20.0) / 20.0;
  return out;
}

/**
 * Builds bounds-checked BigInt64Array(1) categorical inputs for `landing_mlp.onnx`.
 */
export function buildLandingCategoricals(
  query: SanitizedQuery,
  candStrokeCode: number
): LandingCategoricals {
  const incType = clampInt(query.incoming_core_type_code, 0, 10, 10);
  const incZone = clampInt(query.incoming_landing_zone, 0, 10, 0);
  const playerIso = clampInt(ISO_MAP[query.persona] ?? 3, 0, 3, 3);
  const candStroke = clampInt(candStrokeCode, 0, 9, 0);

  return {
    inc_type: new BigInt64Array([BigInt(incType)]),
    inc_zone: new BigInt64Array([BigInt(incZone)]),
    player_iso: new BigInt64Array([BigInt(playerIso)]),
    cand_stroke: new BigInt64Array([BigInt(candStroke)]),
  };
}

/**
 * Builds Float32Array(25) for `win_predictor.onnx` matching `src/models/win_prob.py`.
 */
export function buildWinProbFeatures(
  query: SanitizedQuery,
  candStrokeCode: number,
  safeXm: number,
  safeYm: number,
  zoneId: number
): Float32Array {
  const strokeFeats = buildStrokeFeatures(query);
  const out = new Float32Array(25);
  // Indices 0..14 match stroke_classifier without player_iso_code / opponent_iso_code
  for (let i = 0; i <= 14; i += 1) {
    out[i] = strokeFeats[i];
  }

  const dxOpp = query.opponent_x_m - query.player_x_m;
  const dyOpp = query.opponent_y_m - query.player_y_m;
  const safeLandingX = finiteOr(safeXm, T_POINTS.OPPONENT_T_X_M);
  const safeLandingY = finiteOr(safeYm, T_POINTS.OPPONENT_T_Y_M);

  out[15] = dxOpp;
  out[16] = dyOpp;
  out[17] = Math.hypot(dxOpp, dyOpp);
  out[18] = Math.hypot(
    query.player_x_m - T_POINTS.PLAYER_T_X_M,
    query.player_y_m - T_POINTS.PLAYER_T_Y_M
  );
  out[19] = Math.hypot(
    query.opponent_x_m - T_POINTS.OPPONENT_T_X_M,
    query.opponent_y_m - T_POINTS.OPPONENT_T_Y_M
  );
  out[20] = clampInt(candStrokeCode, 0, 9, 0);
  out[21] = safeLandingX;
  out[22] = safeLandingY;
  out[23] = clampInt(zoneId, 1, 10, 5);
  out[24] = Math.hypot(
    safeLandingX - query.opponent_x_m,
    safeLandingY - query.opponent_y_m
  );
  return out;
}

/**
 * Clips far-court landing coordinates to legal singles bounds [0.10, 5.08] x [6.80, 13.30]
 * and sets `hasMarginWarning` if clipped or within 0.20m of boundary lines (`policy.py:27-45`).
 */
export function snapLandingToLegalCourt(
  xM: number,
  yM: number
): SnappedLanding {
  if (!Number.isFinite(xM) || !Number.isFinite(yM)) {
    return {
      xM: T_POINTS.OPPONENT_T_X_M,
      yM: T_POINTS.OPPONENT_T_Y_M,
      hasMarginWarning: true,
    };
  }

  const snappedX = clamp(
    xM,
    COURT_BOUNDS.MIN_LEGAL_X,
    COURT_BOUNDS.MAX_LEGAL_X
  );
  const snappedY = clamp(
    yM,
    COURT_BOUNDS.MIN_LEGAL_Y,
    COURT_BOUNDS.MAX_LEGAL_Y
  );
  const t = COURT_BOUNDS.MARGIN_THRESHOLD;

  const nearSideline =
    snappedX <= COURT_BOUNDS.MIN_LEGAL_X + t ||
    snappedX >= COURT_BOUNDS.MAX_LEGAL_X - t;
  const nearBaseline =
    snappedY >= COURT_BOUNDS.MAX_LEGAL_Y - t ||
    snappedY <= COURT_BOUNDS.MIN_LEGAL_Y + t;

  return {
    xM: snappedX,
    yM: snappedY,
    hasMarginWarning:
      nearSideline || nearBaseline || snappedX !== xM || snappedY !== yM,
  };
}

/**
 * Applies REGIONAL_BOOSTS for the active persona and re-normalizes probabilities (`policy.py:186-190`).
 */
export function applyRegionalBoosts(
  probs: ArrayLike<number>,
  persona: Persona
): Float32Array {
  const adjusted = new Float32Array(10);
  for (let i = 0; i < 10; i += 1) {
    const raw = Number(probs[i] ?? 0);
    adjusted[i] = Number.isFinite(raw) && raw > 0 ? raw : 0;
  }

  if (persona !== 'Neutral') {
    const boosts = REGIONAL_BOOSTS[persona] ?? {};
    for (const [idxStr, multiplier] of Object.entries(boosts)) {
      const idx = Number(idxStr);
      if (idx >= 0 && idx < 10) {
        adjusted[idx] *= multiplier;
      }
    }
  }

  let sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += adjusted[i];
  }
  const divisor = sum > 0 ? sum : 1;
  for (let i = 0; i < 10; i += 1) {
    adjusted[i] /= divisor;
  }
  return adjusted;
}

/**
 * Selects the top 3 stroke codes sorted descending by adjusted probability (`policy.py:193`).
 */
export function selectTop3StrokeCodes(adjustedProbs: ArrayLike<number>): number[] {
  const indices = Array.from({ length: 10 }, (_, idx) => idx);
  indices.sort((a, b) => (adjustedProbs[b] ?? 0) - (adjustedProbs[a] ?? 0));
  return indices.slice(0, 3);
}

/**
 * Hydrates Top-3 candidates, re-sorts by win probability descending, and formats the
 * regional differential badge matching `src/models/policy.py:269-315`.
 */
export function buildTacticalRecommendation(params: {
  query: SanitizedQuery;
  adjustedProbs: ArrayLike<number>;
  baselineProbs: ArrayLike<number>;
  candidates: CandidateInferenceInput[];
}): TacticalRecommendation {
  const { query, adjustedProbs, baselineProbs, candidates } = params;
  const isDefensiveContext =
    query.incoming_core_type_code === 0 ||
    query.incoming_core_type_code === 6 ||
    query.player_y_m < 1.5;

  const hydrated: CandidateRecommendation[] = candidates.map((c, idx) => {
    const rawWin = Number.isFinite(c.winProb) ? c.winProb : 0.5;
    const winProb = clamp(rawWin, 0.0, 1.0);
    const rawClsProb = Number.isFinite(c.classifierProb) ? c.classifierProb : 0;
    const strokeName = CORE_CLASSES[String(c.strokeCode)] ?? 'clear';

    return {
      rank: idx + 1,
      stroke_code: c.strokeCode,
      stroke_name: strokeName,
      classifier_prob: clamp(rawClsProb, 0.0, 1.0),
      win_prob: winProb,
      landing_x_m: Number(c.safeXm.toFixed(2)),
      landing_y_m: Number(c.safeYm.toFixed(2)),
      landing_x_norm: Number((c.safeXm / COURT.widthM).toFixed(3)),
      landing_y_norm: Number((c.safeYm / COURT.lengthM).toFixed(3)),
      landing_zone: c.zoneId,
      has_margin_warning: c.hasMarginWarning,
      is_defensive_recovery:
        isDefensiveContext &&
        (c.strokeCode === 2 || c.strokeCode === 5 || c.strokeCode === 7),
      tactical_cue:
        TACTICAL_COACHING_MATRIX[String(c.strokeCode)] ??
        TACTICAL_COACHING_MATRIX['1'],
    };
  });

  hydrated.sort((a, b) => b.win_prob - a.win_prob);
  hydrated.forEach((cand, idx) => {
    cand.rank = idx + 1;
  });

  let differentialBadge: string | null = null;
  if (query.persona !== 'Neutral' && query.persona in REGIONAL_BOOSTS) {
    const primaryCode = hydrated[0].stroke_code;
    const baseP = Number(baselineProbs[primaryCode] ?? 0);
    const persP = Number(adjustedProbs[primaryCode] ?? 0);
    const deltaPct = Math.round((persP - baseP) * 1000) / 10;
    const sign = deltaPct >= 0 ? '+' : '';
    const deltaStr = Number.isInteger(deltaPct)
      ? String(deltaPct)
      : deltaPct.toFixed(1);
    differentialBadge = `${sign}${deltaStr}% ${toTitleCase(hydrated[0].stroke_name)} Likelihood under ${query.persona} Tactical DNA`;
  }

  return {
    primary: hydrated[0],
    alternatives: hydrated.slice(1, 3),
    active_persona: query.persona,
    differential_badge: differentialBadge,
  };
}
