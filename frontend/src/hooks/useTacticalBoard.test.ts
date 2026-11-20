import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COURT_BOUNDS } from '../config/policyConfig';
import { WEAKNESS_STORAGE_KEY } from '../drills/weaknessProfiler';
import type {
  ITacticalPredictor,
  TacticalQuery,
  TacticalRecommendation,
} from '../types/tactical';
import { discretizeZone } from '../utils/courtGeometry';
import { useTacticalBoard } from './useTacticalBoard';

vi.mock('../api/tier2Client', () => ({
  checkLatestModel: () => Promise.resolve(null),
  clearTelemetryQueue: vi.fn(),
  flushTelemetryBeacon: vi.fn(),
  queueTelemetryEvent: vi.fn(),
}));

function makeRecommendation(
  winProb: number,
  isDefensiveRecovery = false
): TacticalRecommendation {
  const primary = {
    rank: 1,
    stroke_code: 2,
    stroke_name: 'clear',
    classifier_prob: 0.65,
    win_prob: winProb,
    landing_x_m: 2.59,
    landing_y_m: 11.5,
    landing_x_norm: 0.5,
    landing_y_norm: 0.85,
    landing_zone: 8,
    has_margin_warning: false,
    is_defensive_recovery: isDefensiveRecovery,
    tactical_cue: {
      en: 'Deep clear',
      id: 'Clear dalam',
      ms: 'Clear dalam',
      th: 'โยนลึก',
    },
  };
  return {
    primary,
    alternatives: [],
    active_persona: 'Neutral',
    differential_badge: null,
  };
}

describe('useTacticalBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('applyRadarUpdate updates player, shuttle, opponent, stroke, and ballRound atomically and clamps out-of-bounds values', async () => {
    const predictor: ITacticalPredictor = {
      predict: vi.fn().mockResolvedValue(makeRecommendation(0.65)),
    };

    const { result, unmount } = renderHook(() => useTacticalBoard(predictor));

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.applyRadarUpdate({
        playerX: 1.5,
        playerY: 2.2,
        shuttleX: 3.8,
        shuttleY: 4.5,
        opponentX: 2.0,
        opponentY: 11.2,
        incomingStrokeCode: 4,
        ballRound: 5,
      });
    });

    expect(result.current.query.player_x_m).toBeCloseTo(1.5, 4);
    expect(result.current.query.player_y_m).toBeCloseTo(2.2, 4);
    expect(result.current.query.incoming_landing_x_m).toBeCloseTo(3.8, 4);
    expect(result.current.query.incoming_landing_y_m).toBeCloseTo(4.5, 4);
    expect(result.current.query.incoming_landing_zone).toBe(
      discretizeZone(3.8, 4.5)
    );
    expect(result.current.query.opponent_x_m).toBeCloseTo(2.0, 4);
    expect(result.current.query.opponent_y_m).toBeCloseTo(11.2, 4);
    expect(result.current.query.incoming_core_type_code).toBe(4);
    expect(result.current.query.ball_round).toBe(5);

    // Out-of-bounds values are clamped safely to court envelopes
    act(() => {
      result.current.applyRadarUpdate({
        playerX: -10,
        playerY: 50,
        shuttleX: 99,
        shuttleY: -5,
        opponentX: 99,
        opponentY: 0,
        incomingStrokeCode: 42,
        ballRound: -3,
      });
    });

    expect(result.current.query.player_x_m).toBeGreaterThanOrEqual(
      COURT_BOUNDS.MIN_ENVELOPE_X
    );
    expect(result.current.query.player_x_m).toBeLessThanOrEqual(
      COURT_BOUNDS.MAX_ENVELOPE_X
    );
    expect(result.current.query.player_y_m).toBeLessThanOrEqual(6.7);
    expect(result.current.query.incoming_landing_x_m).toBeLessThanOrEqual(
      COURT_BOUNDS.MAX_ENVELOPE_X
    );
    expect(result.current.query.incoming_landing_y_m).toBeGreaterThanOrEqual(
      COURT_BOUNDS.MIN_ENVELOPE_Y
    );
    expect(result.current.query.opponent_x_m).toBeLessThanOrEqual(
      COURT_BOUNDS.MAX_ENVELOPE_X
    );
    expect(result.current.query.opponent_y_m).toBeGreaterThanOrEqual(6.7);
    expect(result.current.query.incoming_core_type_code).toBe(10);
    expect(result.current.query.ball_round).toBe(1);

    await act(async () => {
      await Promise.resolve();
    });

    unmount();
  });

  it('applyRadarUpdate without shuttle coordinates respects independentShuttle flag', async () => {
    const predictor: ITacticalPredictor = {
      predict: vi.fn().mockResolvedValue(makeRecommendation(0.65)),
    };

    const { result, unmount } = renderHook(() => useTacticalBoard(predictor));

    await act(async () => {
      await Promise.resolve();
    });

    // When independentShuttle is false (default), shuttle syncs to clamped player coords
    act(() => {
      result.current.applyRadarUpdate({
        playerX: 1.2,
        playerY: 1.8,
      });
    });

    expect(result.current.query.player_x_m).toBeCloseTo(1.2, 4);
    expect(result.current.query.player_y_m).toBeCloseTo(1.8, 4);
    expect(result.current.query.incoming_landing_x_m).toBeCloseTo(1.2, 4);
    expect(result.current.query.incoming_landing_y_m).toBeCloseTo(1.8, 4);

    // Enable independentShuttle and set distinct shuttle position
    act(() => {
      result.current.setIndependentShuttle(true);
      result.current.setShuttlePosition(4.1, 5.2);
    });

    // Subsequent applyRadarUpdate without shuttleX/Y must leave shuttle untouched
    act(() => {
      result.current.applyRadarUpdate({
        playerX: 2.1,
        playerY: 2.9,
      });
    });

    expect(result.current.query.player_x_m).toBeCloseTo(2.1, 4);
    expect(result.current.query.player_y_m).toBeCloseTo(2.9, 4);
    expect(result.current.query.incoming_landing_x_m).toBeCloseTo(4.1, 4);
    expect(result.current.query.incoming_landing_y_m).toBeCloseTo(5.2, 4);

    await act(async () => {
      await Promise.resolve();
    });

    unmount();
  });

  it('debounces recordWeakness localStorage writes by 600ms under rapid 60Hz setPlayerPosition drags', async () => {
    const predictor: ITacticalPredictor = {
      predict: vi.fn().mockResolvedValue(makeRecommendation(0.35)),
    };
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    const { result, unmount } = renderHook(() => useTacticalBoard(predictor));

    // Flush initial prediction promise without advancing 600ms
    await act(async () => {
      await Promise.resolve();
    });

    // Simulate 20 rapid 60Hz pointer updates (~16ms apart = 320ms total)
    for (let i = 1; i <= 20; i += 1) {
      await act(async () => {
        result.current.setPlayerPosition(0.5 + i * 0.2, 1.0 + i * 0.2);
        await vi.advanceTimersByTimeAsync(16);
      });
    }

    const weaknessWritesDuringDrag = setItemSpy.mock.calls.filter(
      ([key]) => key === WEAKNESS_STORAGE_KEY
    );
    expect(weaknessWritesDuringDrag).toHaveLength(0);

    // Advance past 600ms debounce window after pointer settles
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });

    const weaknessWritesAfterSettle = setItemSpy.mock.calls.filter(
      ([key]) => key === WEAKNESS_STORAGE_KEY
    );
    expect(weaknessWritesAfterSettle).toHaveLength(1);

    const settledZone = Math.min(
      Math.max(discretizeZone(0.5 + 20 * 0.2, 1.0 + 20 * 0.2), 1),
      9
    );
    expect(result.current.weaknessProfile.totalLogged).toBe(1);
    expect(result.current.weaknessProfile.counts[`2:${settledZone}`]).toBe(1);

    unmount();
  });

  it('cancels pending weakness write when moving to a strong zone or calling resetWeaknessProfile before 600ms', async () => {
    const predictMock = vi.fn(async (q: TacticalQuery) => {
      // Weak zone when player_x_m < 2.0, strong zone otherwise
      return q.player_x_m < 2.0
        ? makeRecommendation(0.35)
        : makeRecommendation(0.72);
    });
    const predictor: ITacticalPredictor = { predict: predictMock };
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    const { result, unmount } = renderHook(() => useTacticalBoard(predictor));

    // Initial position is T-point (x=2.59 -> strong zone)
    await act(async () => {
      await Promise.resolve();
    });

    // Drag into weak zone
    act(() => {
      result.current.setPlayerPosition(1.0, 2.0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    // Move out into strong zone before 600ms elapses
    act(() => {
      result.current.setPlayerPosition(3.5, 3.0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(
      setItemSpy.mock.calls.filter(([key]) => key === WEAKNESS_STORAGE_KEY)
    ).toHaveLength(0);
    expect(result.current.weaknessProfile.totalLogged).toBe(0);

    // Now drag into weak zone again and call resetWeaknessProfile() before 600ms
    act(() => {
      result.current.setPlayerPosition(1.0, 2.0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.resetWeaknessProfile();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(
      setItemSpy.mock.calls.filter(([key]) => key === WEAKNESS_STORAGE_KEY)
    ).toHaveLength(0);
    expect(result.current.weaknessProfile.totalLogged).toBe(0);

    unmount();
  });
});
