import type { Language } from '../types/tactical';

export interface ZoneLabelEntry {
  readonly line1: string;
  readonly line2: string;
  readonly full: string;
}

const OUT_OF_BOUNDS_LABELS: Record<Language, ZoneLabelEntry> = {
  en: { line1: 'Out', line2: '', full: 'Out of Bounds' },
  id: { line1: 'Keluar', line2: '', full: 'Keluar' },
  ms: { line1: 'Keluar', line2: '', full: 'Keluar' },
  th: { line1: 'ออกนอกสนาม', line2: '', full: 'ออกนอกสนาม' },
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

const ZONE_LABELS_ID_MS: Record<number, ZoneLabelEntry> = {
  1: { line1: 'Depan', line2: 'Kiri', full: 'Depan Kiri' },
  2: { line1: 'Depan', line2: 'Tengah', full: 'Depan Tengah' },
  3: { line1: 'Depan', line2: 'Kanan', full: 'Depan Kanan' },
  4: { line1: 'Tengah', line2: 'Kiri', full: 'Tengah Kiri' },
  5: { line1: 'Tengah', line2: '', full: 'Tengah' },
  6: { line1: 'Tengah', line2: 'Kanan', full: 'Tengah Kanan' },
  7: { line1: 'Belakang', line2: 'Kiri', full: 'Belakang Kiri' },
  8: { line1: 'Belakang', line2: 'Tengah', full: 'Belakang Tengah' },
  9: { line1: 'Belakang', line2: 'Kanan', full: 'Belakang Kanan' },
};

const ZONE_LABELS_TH: Record<number, ZoneLabelEntry> = {
  1: { line1: 'หน้าซ้าย', line2: '', full: 'หน้าซ้าย' },
  2: { line1: 'หน้ากลาง', line2: '', full: 'หน้ากลาง' },
  3: { line1: 'หน้าขวา', line2: '', full: 'หน้าขวา' },
  4: { line1: 'กลางซ้าย', line2: '', full: 'กลางซ้าย' },
  5: { line1: 'กลางสนาม', line2: '', full: 'กลางสนาม' },
  6: { line1: 'กลางขวา', line2: '', full: 'กลางขวา' },
  7: { line1: 'หลังซ้าย', line2: '', full: 'หลังซ้าย' },
  8: { line1: 'หลังกลาง', line2: '', full: 'หลังกลาง' },
  9: { line1: 'หลังขวา', line2: '', full: 'หลังขวา' },
};

const ZONE_LABELS: Record<Language, Record<number, ZoneLabelEntry>> = {
  en: ZONE_LABELS_EN,
  id: ZONE_LABELS_ID_MS,
  ms: ZONE_LABELS_ID_MS,
  th: ZONE_LABELS_TH,
};

function resolveLanguage(language?: Language): Language {
  if (language && language in ZONE_LABELS) {
    return language;
  }
  return 'en';
}

/**
 * Returns structured two-line + inline plain-language labels for a far-court zone (1-9)
 * localized across EN, ID, MS, and TH with safe fallback to EN.
 */
export function getZoneLabelParts(
  zone: number,
  language: Language = 'en'
): ZoneLabelEntry {
  const lang = resolveLanguage(language);
  const outOfBounds = OUT_OF_BOUNDS_LABELS[lang];
  if (!Number.isFinite(zone)) {
    return outOfBounds;
  }

  const normalizedZone = Math.trunc(zone);
  return ZONE_LABELS[lang][normalizedZone] ?? outOfBounds;
}

/**
 * Returns the inline plain-language label for a far-court zone (e.g., "Front Left", "Depan Kiri", "หน้าซ้าย").
 */
export function getZoneLabel(zone: number, language: Language = 'en'): string {
  return getZoneLabelParts(zone, language).full;
}
