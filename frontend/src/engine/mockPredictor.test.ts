import { describe, expect, it } from 'vitest';
import { COURT_BOUNDS } from '../config/policyConfig';
import type { TacticalQuery } from '../types/tactical';
import { discretizeZone } from '../utils/courtGeometry';
import { MockTacticalPredictor, mockPredictor } from './mockPredictor';

function makeQuery(overrides: Partial<TacticalQuery> = {}): TacticalQuery {
  return {
    player_x_m: 2.59,
    player_y_m: 3.35,
    opponent_x_m: 2.59,
    opponent_y_m: 10.05,
    incoming_core_type_code: 2,
    incoming_landing_x_m: 2.59,
    incoming_landing_y_m: 3.35,
    incoming_landing_zone: 10,
    acting_score: 0,
    opponent_score: 0,
    ball_round: 3,
    persona: 'Neutral',
    ...overrides,
  };
}

describe('MockTacticalPredictor', () => {
  it('implements ITacticalPredictor and returns Top-3 candidates within legal court bounds', async () => {
    const rec = await mockPredictor.predict(
      makeQuery({ player_x_m: -5, player_y_m: 2, opponent_x_m: 99, opponent_y_m: 14 })
    );

    const all = [rec.primary, ...rec.alternatives];
    expect(all).toHaveLength(3);
    expect(all.map((c) => c.rank)).toEqual([1, 2, 3]);

    for (const candidate of all) {
      expect(candidate.landing_x_m).toBeGreaterThanOrEqual(COURT_BOUNDS.MIN_LEGAL_X);
      expect(candidate.landing_x_m).toBeLessThanOrEqual(COURT_BOUNDS.MAX_LEGAL_X);
      expect(candidate.landing_y_m).toBeGreaterThanOrEqual(COURT_BOUNDS.MIN_LEGAL_Y);
      expect(candidate.landing_y_m).toBeLessThanOrEqual(COURT_BOUNDS.MAX_LEGAL_Y);
      expect(candidate.landing_zone).toBe(
        discretizeZone(candidate.landing_x_m, candidate.landing_y_m)
      );
      expect(candidate.tactical_cue.en).toBeTruthy();
      expect(candidate.tactical_cue.id).toBeTruthy();
      expect(candidate.tactical_cue.ms).toBeTruthy();
      expect(candidate.tactical_cue.th).toBeTruthy();
    }
  });

  it('favors short/long service when ball_round === 1', async () => {
    const rec = await mockPredictor.predict(
      makeQuery({ ball_round: 1, incoming_core_type_code: 10 })
    );

    const topTwoCodes = [rec.primary.stroke_code, rec.alternatives[0].stroke_code];
    expect(topTwoCodes).toContain(8);
    expect(topTwoCodes).toContain(9);
  });

  it('applies INA/MAS/THA persona boosts and emits structured differential_meta and plain-language differential_badge', async () => {
    const predictor = new MockTacticalPredictor();

    const neutral = await predictor.predict(makeQuery({ persona: 'Neutral' }));
    expect(neutral.differential_badge).toBeNull();
    expect(neutral.differential_meta).toBeNull();

    const ina = await predictor.predict(makeQuery({ persona: 'INA' }));
    expect(ina.active_persona).toBe('INA');
    expect(ina.differential_meta).toEqual({
      delta_pct: 15,
      stroke_code: 4,
      persona: 'INA',
    });
    expect(ina.differential_badge).toBe('+15% Net Shot (Indonesia style)');
    expect(ina.differential_badge).not.toContain('INA');
    expect(ina.differential_badge).not.toContain('Tactical DNA');

    const mas = await predictor.predict(makeQuery({ persona: 'MAS' }));
    expect(mas.active_persona).toBe('MAS');
    expect(mas.differential_meta).toEqual({
      delta_pct: 15,
      stroke_code: 0,
      persona: 'MAS',
    });
    expect(mas.differential_badge).toBe('+15% Smash (Malaysia style)');
    expect(mas.differential_badge).not.toContain('MAS');

    const tha = await predictor.predict(makeQuery({ persona: 'THA' }));
    expect(tha.active_persona).toBe('THA');
    expect(tha.differential_meta).toEqual({
      delta_pct: 12,
      stroke_code: 2,
      persona: 'THA',
    });
    expect(tha.differential_badge).toBe('+12% Clear (Thailand style)');
    expect(tha.differential_badge).not.toContain('THA');
  });

  it('flags has_margin_warning near sidelines and is_defensive_recovery under heavy pressure', async () => {
    // Opponent centered, player deep under heavy smash -> defensive recovery & sideline block/clear
    const rec = await mockPredictor.predict(
      makeQuery({
        player_x_m: 0.25,
        player_y_m: 1.2,
        opponent_x_m: 2.59,
        opponent_y_m: 8.2,
        incoming_core_type_code: 0,
      })
    );

    const all = [rec.primary, ...rec.alternatives];
    expect(all.some((c) => c.is_defensive_recovery)).toBe(true);
    expect(all.some((c) => c.has_margin_warning)).toBe(true);
  });

  it('handles non-finite coordinates safely without NaN', async () => {
    const rec = await mockPredictor.predict(
      makeQuery({
        player_x_m: Number.NaN,
        player_y_m: Number.POSITIVE_INFINITY,
        opponent_x_m: Number.NaN,
        opponent_y_m: Number.NEGATIVE_INFINITY,
      })
    );

    expect(Number.isFinite(rec.primary.landing_x_m)).toBe(true);
    expect(Number.isFinite(rec.primary.landing_y_m)).toBe(true);
    expect(Number.isFinite(rec.primary.win_prob)).toBe(true);
  });
});
