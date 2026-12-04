import { describe, expect, it } from 'vitest';
import type { Language } from '../types/tactical';
import {
  getZoneLabel,
  getZoneLabelParts,
  type ZoneLabelEntry,
} from './zoneLabels';

const EXPECTED_ZONES: Record<number, ZoneLabelEntry> = {
  1: { line1: 'Front', line2: 'Left', full: 'Front Left' },
  2: { line1: 'Front', line2: 'Center', full: 'Front Center' },
  3: { line1: 'Front', line2: 'Right', full: 'Front Right' },
  4: { line1: 'Mid', line2: 'Left', full: 'Mid Left' },
  5: { line1: 'Mid', line2: 'Center', full: 'Mid Center' },
  6: { line1: 'Mid', line2: 'Right', full: 'Mid Right' },
  7: { line1: 'Back', line2: 'Left', full: 'Back Left' },
  8: { line1: 'Back', line2: 'Center', full: 'Back Center' },
  9: { line1: 'Back', line2: 'Right', full: 'Back Right' },
};

describe('zoneLabels', () => {
  it('maps Zones 1 through 9 to exact two-line and inline plain-language labels', () => {
    for (let zone = 1; zone <= 9; zone += 1) {
      const expected = EXPECTED_ZONES[zone];
      expect(getZoneLabelParts(zone)).toEqual(expected);
      expect(getZoneLabel(zone)).toBe(expected.full);
    }
  });

  it('safely handles out-of-bounds, non-finite, and fractional zone inputs', () => {
    const outOfBoundsInputs = [0, 10, -3, Number.NaN, Infinity, -Infinity];
    for (const invalid of outOfBoundsInputs) {
      expect(getZoneLabelParts(invalid)).toEqual({
        line1: 'Out',
        line2: '',
        full: 'Out of Bounds',
      });
      expect(getZoneLabel(invalid)).toBe('Out of Bounds');
    }

    expect(getZoneLabelParts(1.8)).toEqual(EXPECTED_ZONES[1]);
    expect(getZoneLabel(1.8)).toBe('Front Left');
  });

  it('returns valid non-empty labels for all supported Language codes', () => {
    const languages: Language[] = ['en', 'id', 'ms', 'th'];
    for (const lang of languages) {
      const parts = getZoneLabelParts(5, lang);
      expect(parts.line1.length).toBeGreaterThan(0);
      expect(parts.line2.length).toBeGreaterThan(0);
      expect(getZoneLabel(5, lang)).toBe(parts.full);
    }
  });
});
