import { describe, expect, it } from 'vitest';
import { generateDrillPlan } from './drillGenerator';
import type { WeaknessProfile } from './weaknessProfiler';

const EMPTY_PROFILE: WeaknessProfile = {
  version: 2,
  totalLogged: 0,
  counts: {},
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const POPULATED_PROFILE: WeaknessProfile = {
  version: 2,
  totalLogged: 9,
  counts: {
    '5:9': 5,
    '3:2': 3,
    '7:4': 1,
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('drillGenerator', () => {
  it('generates a 3-week default BWF singles plan when profile is empty', () => {
    const plan = generateDrillPlan(EMPTY_PROFILE, { weeks: 3, language: 'en' });

    expect(plan.totalWeeks).toBe(3);
    expect(plan.language).toBe('en');
    expect(plan.weeks).toHaveLength(3);

    for (const weekPlan of plan.weeks) {
      expect(weekPlan.sessions.length).toBeGreaterThanOrEqual(2);
      for (const session of weekPlan.sessions) {
        expect(session.targetStrokeCode).toBeGreaterThanOrEqual(0);
        expect(session.targetStrokeCode).toBeLessThanOrEqual(9);
        expect(session.targetStrokeLabel.length).toBeGreaterThan(0);
        expect(session.targetZone).toBeGreaterThanOrEqual(1);
        expect(session.targetZone).toBeLessThanOrEqual(9);
        expect(session.shuttleVolume).toBeGreaterThan(0);
        expect(session.sets).toBeGreaterThanOrEqual(3);
        expect(session.recoveryCue.length).toBeGreaterThan(0);
        const wordCount = session.audioCallout.trim().split(/\s+/).length;
        expect(wordCount).toBeGreaterThanOrEqual(2);
        expect(wordCount).toBeLessThanOrEqual(4);
      }
    }
  });

  it('prioritizes top logged weaknesses, scales shuttle volume progressively across 4 weeks, clamps invalid weeks, and localizes AUDIO-01 callouts', () => {
    const plan = generateDrillPlan(POPULATED_PROFILE, {
      weeks: 4,
      language: 'id',
    });

    expect(plan.totalWeeks).toBe(4);
    expect(plan.language).toBe('id');
    expect(plan.weeks).toHaveLength(4);

    // Top logged weakness (5:9) appears first in week 1
    expect(plan.weeks[0].sessions[0].targetStrokeCode).toBe(5);
    expect(plan.weeks[0].sessions[0].targetZone).toBe(9);
    expect(plan.weeks[0].sessions[1].targetStrokeCode).toBe(3);
    expect(plan.weeks[0].sessions[1].targetZone).toBe(2);

    // Progressive shuttle volume increases across weeks 1..4
    const week1Vol = plan.weeks[0].sessions[0].shuttleVolume;
    const week2Vol = plan.weeks[1].sessions[0].shuttleVolume;
    const week3Vol = plan.weeks[2].sessions[0].shuttleVolume;
    const week4Vol = plan.weeks[3].sessions[0].shuttleVolume;
    expect(week1Vol).toBeLessThan(week2Vol);
    expect(week2Vol).toBeLessThan(week3Vol);
    expect(week3Vol).toBeLessThan(week4Vol);

    // Localized Indonesian callout should differ from English
    const enPlan = generateDrillPlan(POPULATED_PROFILE, {
      weeks: 4,
      language: 'en',
    });
    expect(plan.weeks[0].sessions[0].audioCallout).not.toBe(
      enPlan.weeks[0].sessions[0].audioCallout
    );

    // Clamping out-of-range weeks to [2, 4]
    const clampedLow = generateDrillPlan(POPULATED_PROFILE, {
      weeks: 1 as unknown as 2,
      language: 'en',
    });
    expect(clampedLow.totalWeeks).toBe(2);
    expect(clampedLow.weeks).toHaveLength(2);

    const clampedHigh = generateDrillPlan(POPULATED_PROFILE, {
      weeks: 8 as unknown as 4,
      language: 'en',
    });
    expect(clampedHigh.totalWeeks).toBe(4);
    expect(clampedHigh.weeks).toHaveLength(4);
  });
});
