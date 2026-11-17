import { beforeEach, describe, expect, it } from 'vitest';
import {
  WEAKNESS_STORAGE_KEY,
  getTopWeaknesses,
  loadWeaknessProfile,
  recordWeakness,
  resetWeaknessProfile,
} from './weaknessProfiler';

describe('weaknessProfiler', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns an empty profile when localStorage is empty, corrupted, oversized, or polluted', () => {
    expect(loadWeaknessProfile()).toEqual({
      version: 2,
      totalLogged: 0,
      counts: {},
      updatedAt: expect.any(String),
    });

    // Corrupted JSON
    window.localStorage.setItem(WEAKNESS_STORAGE_KEY, '{not-valid-json');
    expect(loadWeaknessProfile().totalLogged).toBe(0);
    expect(loadWeaknessProfile().counts).toEqual({});

    // Oversized (> 65536 chars)
    const oversized = JSON.stringify({
      version: 2,
      counts: { '0:1': 1 },
      padding: 'x'.repeat(66_000),
    });
    window.localStorage.setItem(WEAKNESS_STORAGE_KEY, oversized);
    expect(loadWeaknessProfile().totalLogged).toBe(0);
    expect(loadWeaknessProfile().counts).toEqual({});

    // Prototype-pollution & out-of-range keys
    const polluted =
      '{"version":2,"counts":{"__proto__":99,"constructor":50,"prototype":12,"10:1":4,"0:0":3,"0:10":7,"-1:2":8,"2:5":3,"4:9":2.7,"3:1":-5}}';
    window.localStorage.setItem(WEAKNESS_STORAGE_KEY, polluted);
    const loaded = loadWeaknessProfile();
    expect(Object.prototype.hasOwnProperty.call(loaded.counts, '__proto__')).toBe(
      false
    );
    expect(Object.prototype.hasOwnProperty.call(loaded.counts, 'constructor')).toBe(
      false
    );
    expect(Object.prototype.hasOwnProperty.call(loaded.counts, 'prototype')).toBe(
      false
    );
    // Only valid integer key "2:5" -> 3 should survive
    expect(loaded.counts).toEqual({ '2:5': 3 });
    expect(loaded.totalLogged).toBe(3);
  });

  it('records and clamps stroke (0..9) and zone (1..9), persists to localStorage, and returns deterministic top weaknesses', () => {
    // Stroke 10 (serve start) maps to 8; zone 0 clamps to 1
    recordWeakness(10, 0, 'low_win_prob');
    // Stroke 2, zone 8 logged 3 times
    recordWeakness(2, 8, 'defensive_recovery');
    recordWeakness(2, 8, 'low_win_prob');
    recordWeakness(2, 8, 'low_win_prob');
    // Stroke 1, zone 1 logged 2 times
    recordWeakness(1, 1, 'low_win_prob');
    const latest = recordWeakness(1, 1, 'low_win_prob');

    expect(latest.totalLogged).toBe(6);
    expect(latest.counts['8:1']).toBe(1);
    expect(latest.counts['2:8']).toBe(3);
    expect(latest.counts['1:1']).toBe(2);

    const persisted = loadWeaknessProfile();
    expect(persisted.totalLogged).toBe(6);
    expect(persisted.counts).toEqual(latest.counts);

    const top = getTopWeaknesses(persisted, 3);
    expect(top).toHaveLength(3);
    expect(top[0]).toMatchObject({ strokeCode: 2, zone: 8, count: 3 });
    expect(top[1]).toMatchObject({ strokeCode: 1, zone: 1, count: 2 });
    expect(top[2]).toMatchObject({ strokeCode: 8, zone: 1, count: 1 });
    expect(top[0].strokeLabel.length).toBeGreaterThan(0);
  });

  it('resets the weakness profile in localStorage and returns a zeroed profile', () => {
    recordWeakness(4, 5, 'low_win_prob');
    expect(loadWeaknessProfile().totalLogged).toBe(1);

    const reset = resetWeaknessProfile();
    expect(reset.totalLogged).toBe(0);
    expect(reset.counts).toEqual({});
    expect(window.localStorage.getItem(WEAKNESS_STORAGE_KEY)).toBeNull();
    expect(loadWeaknessProfile().totalLogged).toBe(0);
  });
});
