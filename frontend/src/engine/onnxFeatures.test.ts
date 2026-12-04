import { describe, expect, it } from 'vitest';
import type { TacticalQuery } from '../types/tactical';
import {
  applyRegionalBoosts,
  buildLandingCategoricals,
  buildLandingContinuous,
  buildStrokeFeatures,
  buildTacticalRecommendation,
  buildWinProbFeatures,
  sanitizeQuery,
  selectTop3StrokeCodes,
  snapLandingToLegalCourt,
} from './onnxFeatures';

function makeBaseQuery(overrides: Partial<TacticalQuery> = {}): TacticalQuery {
  return {
    player_x_m: 2.59,
    player_y_m: 3.35,
    opponent_x_m: 2.59,
    opponent_y_m: 10.05,
    incoming_core_type_code: 2,
    incoming_landing_x_m: 2.59,
    incoming_landing_y_m: 3.35,
    incoming_landing_zone: 10,
    acting_score: 12,
    opponent_score: 10,
    ball_round: 4,
    persona: 'Neutral',
    ...overrides,
  };
}

describe('onnxFeatures', () => {
  describe('Test 1: sanitizeQuery (V5 input validation & clamping)', () => {
    it('clamps out-of-range coordinates, scores, and ball_round', () => {
      const sanitized = sanitizeQuery(
        makeBaseQuery({
          player_x_m: -5,
          player_y_m: 12, // must clamp to near-court max 6.60
          opponent_x_m: 99,
          opponent_y_m: 2, // must clamp to far-court min 6.80
          acting_score: 45,
          opponent_score: -3,
          ball_round: 0,
          incoming_core_type_code: 25,
          incoming_landing_zone: -4,
        })
      );

      expect(sanitized.player_x_m).toBe(-1.0);
      expect(sanitized.player_y_m).toBe(6.6);
      expect(sanitized.opponent_x_m).toBe(6.18);
      expect(sanitized.opponent_y_m).toBe(6.8);
      expect(sanitized.acting_score).toBe(30);
      expect(sanitized.opponent_score).toBe(0);
      expect(sanitized.ball_round).toBe(1);
      // ball_round === 1 triggers serve sentinel
      expect(sanitized.incoming_core_type_code).toBe(10);
      expect(sanitized.incoming_landing_zone).toBe(0);
    });

    it('replaces NaN and Infinity with safe T-point and default values', () => {
      const sanitized = sanitizeQuery(
        makeBaseQuery({
          player_x_m: Number.NaN,
          player_y_m: Number.POSITIVE_INFINITY,
          opponent_x_m: Number.NEGATIVE_INFINITY,
          opponent_y_m: Number.NaN,
          acting_score: Number.NaN,
          opponent_score: Number.POSITIVE_INFINITY,
          ball_round: Number.NaN,
          incoming_core_type_code: Number.NaN,
          incoming_landing_x_m: null,
          incoming_landing_y_m: undefined,
          incoming_landing_zone: Number.NaN,
        })
      );

      expect(sanitized.player_x_m).toBe(2.59);
      expect(sanitized.player_y_m).toBe(3.35);
      expect(sanitized.opponent_x_m).toBe(2.59);
      expect(sanitized.opponent_y_m).toBe(10.05);
      expect(sanitized.acting_score).toBe(0);
      expect(sanitized.opponent_score).toBe(0);
      expect(sanitized.ball_round).toBeGreaterThanOrEqual(1);
      expect(sanitized.incoming_landing_x_m).toBe(2.59);
      expect(sanitized.incoming_landing_y_m).toBe(3.35);
      expect(Number.isFinite(sanitized.incoming_core_type_code)).toBe(true);
      expect(Number.isFinite(sanitized.incoming_landing_zone)).toBe(true);
    });
  });

  describe('Test 2: buildStrokeFeatures (Float32Array(17))', () => {
    it('builds 17-float tensor matching stroke.py with serve sentinels and clutch score', () => {
      const serveSanitized = sanitizeQuery(
        makeBaseQuery({
          ball_round: 1,
          incoming_core_type_code: 2,
          incoming_landing_zone: 5,
          acting_score: 20,
          opponent_score: 19,
          persona: 'INA',
        })
      );

      const feats = buildStrokeFeatures(serveSanitized);
      expect(feats).toBeInstanceOf(Float32Array);
      expect(feats.length).toBe(17);
      expect(feats[4]).toBe(10); // serve sentinel incCode
      expect(feats[7]).toBe(0); // serve sentinel incZone
      expect(feats[8]).toBe(1); // is_serve
      expect(feats[9]).toBe(20); // unscaled acting_score
      expect(feats[10]).toBe(19); // unscaled opponent_score
      expect(feats[11]).toBe(1); // score_differential
      expect(feats[12]).toBe(1); // is_game_point
      expect(feats[13]).toBeCloseTo(0.5, 5); // clutch_score = 1 / (1 + |1|)
      expect(feats[14]).toBe(1); // unscaled ball_round
      expect(feats[15]).toBe(0); // INA -> 0
      expect(feats[16]).toBe(3); // opponent_iso_code -> 3 (OTHER)
    });

    it('supports Neutral/OTHER override for baseline stroke classification', () => {
      const sanitized = sanitizeQuery(makeBaseQuery({ persona: 'MAS' }));
      expect(buildStrokeFeatures(sanitized)[15]).toBe(1); // MAS -> 1
      expect(buildStrokeFeatures(sanitized, 3)[15]).toBe(3); // Neutral override -> 3
    });
  });

  describe('Test 3: buildLandingContinuous & buildLandingCategoricals', () => {
    it('builds Float32Array(10) with normalized coordinates, scaled scores, and capped ball_round', () => {
      const sanitized = sanitizeQuery(
        makeBaseQuery({
          player_x_m: 2.59,
          player_y_m: 3.35,
          opponent_x_m: 2.59,
          opponent_y_m: 10.05,
          acting_score: 15,
          opponent_score: 10,
          ball_round: 28,
        })
      );

      const cont = buildLandingContinuous(sanitized);
      expect(cont).toBeInstanceOf(Float32Array);
      expect(cont.length).toBe(10);
      expect(cont[0]).toBeCloseTo(2.59 / 5.18, 5);
      expect(cont[1]).toBeCloseTo(3.35 / 13.4, 5);
      expect(cont[2]).toBeCloseTo(2.59 / 5.18, 5);
      expect(cont[3]).toBeCloseTo(10.05 / 13.4, 5);
      expect(cont[6]).toBeCloseTo(15 / 30, 5);
      expect(cont[7]).toBeCloseTo(10 / 30, 5);
      expect(cont[8]).toBeCloseTo(5 / 30, 5);
      expect(cont[9]).toBeCloseTo(1.0, 5); // min(28, 20) / 20
    });

    it('builds bounds-checked BigInt64Array(1) categoricals', () => {
      const sanitized = sanitizeQuery(
        makeBaseQuery({
          incoming_core_type_code: 99,
          incoming_landing_zone: -5,
          persona: 'THA',
        })
      );
      const cats = buildLandingCategoricals(sanitized, 42);

      expect(cats.inc_type).toBeInstanceOf(BigInt64Array);
      expect(cats.inc_type[0]).toBe(10n);
      expect(cats.inc_zone[0]).toBe(0n);
      expect(cats.player_iso[0]).toBe(2n); // THA -> 2
      expect(cats.cand_stroke[0]).toBe(9n); // clamped to [0, 9]
    });
  });

  describe('Test 4: buildWinProbFeatures (Float32Array(25))', () => {
    it('builds 25-float tensor matching win_prob.py without ISO codes', () => {
      const sanitized = sanitizeQuery(
        makeBaseQuery({
          player_x_m: 1.59,
          player_y_m: 2.35,
          opponent_x_m: 3.59,
          opponent_y_m: 11.05,
        })
      );

      const wp = buildWinProbFeatures(sanitized, 0, 4.5, 9.5, 6);
      expect(wp).toBeInstanceOf(Float32Array);
      expect(wp.length).toBe(25);
      expect(wp[14]).toBe(4); // ball_round at index 14 (no ISO codes at 15, 16)
      expect(wp[15]).toBeCloseTo(2.0, 5); // dx_opp = 3.59 - 1.59
      expect(wp[16]).toBeCloseTo(8.7, 5); // dy_opp = 11.05 - 2.35
      expect(wp[17]).toBeCloseTo(Math.hypot(2.0, 8.7), 5); // dist_opp
      expect(wp[18]).toBeCloseTo(Math.hypot(-1.0, -1.0), 5); // dist_t_player
      expect(wp[19]).toBeCloseTo(Math.hypot(1.0, 1.0), 5); // dist_t_opponent
      expect(wp[20]).toBe(0); // candStroke
      expect(wp[21]).toBeCloseTo(4.5, 5); // safeXm
      expect(wp[22]).toBeCloseTo(9.5, 5); // safeYm
      expect(wp[23]).toBe(6); // zoneId
      expect(wp[24]).toBeCloseTo(Math.hypot(4.5 - 3.59, 9.5 - 11.05), 5); // opp_disp_to_landing
    });
  });

  describe('Test 5: snapLandingToLegalCourt & buildTacticalRecommendation', () => {
    it('clips coordinates to [0.10, 5.08] x [6.80, 13.30] and flags margin warnings within 0.20m', () => {
      const clipped = snapLandingToLegalCourt(-0.5, 14.0);
      expect(clipped.xM).toBe(0.1);
      expect(clipped.yM).toBe(13.3);
      expect(clipped.hasMarginWarning).toBe(true);

      const nearLine = snapLandingToLegalCourt(0.25, 10.0);
      expect(nearLine.hasMarginWarning).toBe(true);

      const centerSafe = snapLandingToLegalCourt(2.59, 10.05);
      expect(centerSafe.hasMarginWarning).toBe(false);
    });

    it('applies REGIONAL_BOOSTS, re-sorts top 3 by win_prob, clamps non-finite win_prob, and formats differential badge', () => {
      const sanitized = sanitizeQuery(
        makeBaseQuery({
          persona: 'INA',
          incoming_core_type_code: 0, // smash -> defensive pressure
          player_y_m: 3.35,
        })
      );

      const baselineProbs = new Float32Array([
        0.1, // 0 smash
        0.2, // 1 drop
        0.25, // 2 clear
        0.05,
        0.22, // 4 net shot (INA boost 1.15x -> 0.253 before renorm)
        0.05,
        0.05,
        0.08,
        0.0,
        0.0,
      ]);

      const adjusted = applyRegionalBoosts(baselineProbs, 'INA');
      const sum = adjusted.reduce((acc, v) => acc + v, 0);
      expect(sum).toBeCloseTo(1.0, 5);

      const top3 = selectTop3StrokeCodes(adjusted);
      expect(top3.length).toBe(3);
      expect(top3[0]).toBe(4); // net shot boosted above clear

      const rec = buildTacticalRecommendation({
        query: sanitized,
        adjustedProbs: adjusted,
        baselineProbs,
        candidates: [
          {
            strokeCode: 4,
            classifierProb: adjusted[4],
            safeXm: 2.5,
            safeYm: 7.2,
            zoneId: 2,
            hasMarginWarning: false,
            winProb: 0.78,
          },
          {
            strokeCode: 2,
            classifierProb: adjusted[2],
            safeXm: 2.59,
            safeYm: 12.8,
            zoneId: 8,
            hasMarginWarning: false,
            winProb: Number.NaN, // clamps to 0.5
          },
          {
            strokeCode: 1,
            classifierProb: adjusted[1],
            safeXm: 0.2,
            safeYm: 7.5,
            zoneId: 1,
            hasMarginWarning: true,
            winProb: 0.65,
          },
        ],
      });

      expect(rec.primary.stroke_code).toBe(4);
      expect(rec.primary.rank).toBe(1);
      expect(rec.alternatives.map((a) => a.stroke_code)).toEqual([1, 2]);
      expect(rec.alternatives[1].win_prob).toBe(0.5);
      expect(rec.alternatives[1].is_defensive_recovery).toBe(true); // clear under incoming smash
      expect(rec.active_persona).toBe('INA');
      expect(rec.differential_meta).toEqual({
        delta_pct: expect.any(Number),
        stroke_code: 4,
        persona: 'INA',
      });
      expect(rec.differential_badge).toContain('Net Shot (Indonesia style)');
      expect(rec.differential_badge).not.toContain('INA');
      expect(rec.differential_badge).not.toContain('Tactical DNA');
    });
  });
});
