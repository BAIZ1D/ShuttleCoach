import type { Language } from '../types/tactical';

export interface ZoneLabelEntry {
  readonly line1: string;
  readonly line2: string;
  readonly full: string;
}

const OUT_OF_BOUNDS_LABEL: ZoneLabelEntry = {
  line1: 'Out',
  line2: '',
  full: 'Out of Bounds',
};

/**
 * Plain-language Zone 1-9 labels matching `discretizeZone()` row-major order in `courtGeometry.ts`:
 * Row 0 (Forecourt / near net): 1-3 -> Front Left, Front Center, Front Right
 * Row 1 (Midcourt):             4-6 -> Mid Left, Mid Center, Mid Right
 * Row 2 (Rearcourt / baseline): 7-9 -> Back Left, Back Center, Back Right
 */
const ZONE_LABELS_EN: Record<number, ZoneLabelEntry> = {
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

/**
 * Returns structured two-line + inline plain-language labels for a far-court zone (1-9).
 * Accepts `_language` so Phase 16 can plug in `id`/`ms`/`th` dictionaries without changing callers.
 */
export function getZoneLabelParts(
  zone: number,
  _language: Language = 'en'
): ZoneLabelEntry {
  if (!Number.isFinite(zone)) {
    return OUT_OF_BOUNDS_LABEL;
  }

  const normalizedZone = Math.trunc(zone);
  return ZONE_LABELS_EN[normalizedZone] ?? OUT_OF_BOUNDS_LABEL;
}

/**
 * Returns the inline plain-language label for a far-court zone (e.g., "Front Left", "Mid Center").
 */
export function getZoneLabel(zone: number, language: Language = 'en'): string {
  return getZoneLabelParts(zone, language).full;
}
