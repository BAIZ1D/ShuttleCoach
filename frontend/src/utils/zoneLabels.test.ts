import { describe, expect, it } from 'vitest';
import type { Language } from '../types/tactical';
import {
  getZoneLabel,
  getZoneLabelParts,
  type ZoneLabelEntry,
} from './zoneLabels';

const EXPECTED_ZONES_EN: Record<number, ZoneLabelEntry> = {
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

const EXPECTED_ZONES_ID_MS: Record<number, string> = {
  1: 'Depan Kiri',
  2: 'Depan Tengah',
  3: 'Depan Kanan',
  4: 'Tengah Kiri',
  5: 'Tengah',
  6: 'Tengah Kanan',
  7: 'Belakang Kiri',
  8: 'Belakang Tengah',
  9: 'Belakang Kanan',
};

const EXPECTED_ZONES_TH: Record<number, string> = {
  1: 'หน้าซ้าย',
  2: 'หน้ากลาง',
  3: 'หน้าขวา',
  4: 'กลางซ้าย',
  5: 'กลางสนาม',
  6: 'กลางขวา',
  7: 'หลังซ้าย',
  8: 'หลังกลาง',
  9: 'หลังขวา',
};

describe('zoneLabels', () => {
  it('maps Zones 1 through 9 to exact two-line and inline plain-language labels in EN', () => {
    for (let zone = 1; zone <= 9; zone += 1) {
      const expected = EXPECTED_ZONES_EN[zone];
      expect(getZoneLabelParts(zone, 'en')).toEqual(expected);
      expect(getZoneLabel(zone)).toBe(expected.full);
    }
  });

  it('maps Zones 1 through 9 to localized labels in ID and MS with single-line center', () => {
    for (const lang of ['id', 'ms'] as const) {
      for (let zone = 1; zone <= 9; zone += 1) {
        expect(getZoneLabel(zone, lang)).toBe(EXPECTED_ZONES_ID_MS[zone]);
      }
      expect(getZoneLabelParts(5, lang)).toEqual({
        line1: 'Tengah',
        line2: '',
        full: 'Tengah',
      });
      expect(getZoneLabelParts(1, lang)).toEqual({
        line1: 'Depan',
        line2: 'Kiri',
        full: 'Depan Kiri',
      });
    }
  });

  it('maps Zones 1 through 9 to single-line Thai labels so diacritics never collide in SVG', () => {
    for (let zone = 1; zone <= 9; zone += 1) {
      const parts = getZoneLabelParts(zone, 'th');
      expect(parts.line1).toBe(EXPECTED_ZONES_TH[zone]);
      expect(parts.line2).toBe('');
      expect(parts.full).toBe(EXPECTED_ZONES_TH[zone]);
      expect(getZoneLabel(zone, 'th')).toBe(EXPECTED_ZONES_TH[zone]);
    }
  });

  it('safely handles out-of-bounds, non-finite, fractional zones, and invalid language codes', () => {
    const outOfBoundsInputs = [0, 10, -3, Number.NaN, Infinity, -Infinity];
    for (const invalid of outOfBoundsInputs) {
      expect(getZoneLabelParts(invalid, 'en')).toEqual({
        line1: 'Out',
        line2: '',
        full: 'Out of Bounds',
      });
      expect(getZoneLabel(invalid, 'id')).toBe('Keluar');
      expect(getZoneLabel(invalid, 'ms')).toBe('Keluar');
      expect(getZoneLabel(invalid, 'th')).toBe('ออกนอกสนาม');
    }

    expect(getZoneLabelParts(1.8, 'en')).toEqual(EXPECTED_ZONES_EN[1]);
    expect(getZoneLabel(1.8, 'id')).toBe('Depan Kiri');

    // Invalid language falls back cleanly to EN
    expect(getZoneLabel(1, 'fr' as Language)).toBe('Front Left');
    expect(getZoneLabel(99, 'fr' as Language)).toBe('Out of Bounds');
  });
});
