import { describe, expect, it } from 'vitest';
import type { Language, Persona } from '../types/tactical';
import {
  ALL_TRANSLATION_KEYS,
  formatDifferentialBadge,
  getLocalizedPersonaName,
  getLocalizedStrokeName,
  getOfflineStatusLabel,
  t,
  type TranslationKey,
} from './translations';

const LANGUAGES: Language[] = ['en', 'id', 'ms', 'th'];

const FORBIDDEN_JARGON = [
  'DLT',
  'homography',
  'TTS',
  'Tier-2',
  'PII',
  'Acting Score',
  'Ball Round',
  '(v2',
  'Tactical DNA',
];

describe('translations', () => {
  it('provides 100% key parity with non-empty strings across EN, ID, MS, and TH', () => {
    expect(ALL_TRANSLATION_KEYS.length).toBeGreaterThan(40);
    for (const lang of LANGUAGES) {
      for (const key of ALL_TRANSLATION_KEYS) {
        const value = t(key, lang);
        expect(typeof value).toBe('string');
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('contains zero forbidden engineering or ML jargon across all 4 languages', () => {
    for (const lang of LANGUAGES) {
      for (const key of ALL_TRANSLATION_KEYS) {
        const value = t(key, lang);
        const lower = value.toLowerCase();
        for (const forbidden of FORBIDDEN_JARGON) {
          expect(
            lower.includes(forbidden.toLowerCase()),
            `Key "${key}" in "${lang}" contains forbidden jargon "${forbidden}": "${value}"`
          ).toBe(false);
        }
      }
    }
  });

  it('resolves all 11 stroke codes (0..10) to natural grassroots names across EN, ID, MS, and TH', () => {
    const expected: Record<number, Record<Language, string>> = {
      0: { en: 'Smash', id: 'Smes', ms: 'Smesy', th: 'ตบ' },
      1: { en: 'Drop', id: 'Dropshot', ms: 'Drop', th: 'หยอด' },
      2: { en: 'Clear', id: 'Lob', ms: 'Lob', th: 'เคลียร์' },
      3: { en: 'Drive', id: 'Drive', ms: 'Drive', th: 'ดาด' },
      4: { en: 'Net Shot', id: 'Netting', ms: 'Jaring', th: 'หน้าเน็ต' },
      5: { en: 'Lift', id: 'Angkat', ms: 'Angkat', th: 'งัด' },
      6: { en: 'Push', id: 'Dorong', ms: 'Tolak', th: 'ดัน' },
      7: { en: 'Block', id: 'Bertahan', ms: 'Pertahanan', th: 'รับ' },
      8: {
        en: 'Short Serve',
        id: 'Servis Pendek',
        ms: 'Servis Pendek',
        th: 'เสิร์ฟสั้น',
      },
      9: {
        en: 'Long Serve',
        id: 'Servis Panjang',
        ms: 'Servis Panjang',
        th: 'เสิร์ฟยาว',
      },
      10: {
        en: 'Serve Start',
        id: 'Mulai Servis',
        ms: 'Mula Servis',
        th: 'เริ่มเสิร์ฟ',
      },
    };

    for (let code = 0; code <= 10; code += 1) {
      for (const lang of LANGUAGES) {
        expect(getLocalizedStrokeName(code, lang)).toBe(expected[code][lang]);
      }
    }

    // Graceful fallback for unknown stroke codes and invalid languages
    expect(getLocalizedStrokeName(99, 'en')).toBe('Clear');
    expect(getLocalizedStrokeName(Number.NaN, 'id')).toBe('Lob');
    expect(getLocalizedStrokeName(0, 'fr' as Language)).toBe('Smash');
  });

  it('resolves all 4 playstyle personas in full and compact modes', () => {
    const personas: Persona[] = ['Neutral', 'INA', 'MAS', 'THA'];
    const expectedFull: Record<Language, Record<Persona, string>> = {
      en: {
        Neutral: 'All',
        INA: 'Indonesia',
        MAS: 'Malaysia',
        THA: 'Thailand',
      },
      id: {
        Neutral: 'Semua',
        INA: 'Indonesia',
        MAS: 'Malaysia',
        THA: 'Thailand',
      },
      ms: {
        Neutral: 'Semua',
        INA: 'Indonesia',
        MAS: 'Malaysia',
        THA: 'Thailand',
      },
      th: {
        Neutral: 'ทั้งหมด',
        INA: 'อินโดนีเซีย',
        MAS: 'มาเลเซีย',
        THA: 'ไทย',
      },
    };

    for (const lang of LANGUAGES) {
      for (const persona of personas) {
        expect(getLocalizedPersonaName(persona, lang)).toBe(
          expectedFull[lang][persona]
        );
        expect(getLocalizedPersonaName(persona, lang, { compact: false })).toBe(
          expectedFull[lang][persona]
        );
      }
    }

    // Compact Thai header variants for 360px header budget
    expect(getLocalizedPersonaName('Neutral', 'th', { compact: true })).toBe(
      'ทั้งหมด'
    );
    expect(getLocalizedPersonaName('INA', 'th', { compact: true })).toBe(
      'อินโดฯ'
    );
    expect(getLocalizedPersonaName('MAS', 'th', { compact: true })).toBe(
      'มาเลย์'
    );
    expect(getLocalizedPersonaName('THA', 'th', { compact: true })).toBe('ไทย');

    // Invalid language falls back to EN
    expect(getLocalizedPersonaName('INA', 'xx' as Language)).toBe('Indonesia');
  });

  it('formats differential badges without raw INA/MAS/THA or Tactical DNA jargon', () => {
    const meta = { delta_pct: 15, stroke_code: 4, persona: 'INA' as const };
    expect(formatDifferentialBadge(meta, 'en')).toBe(
      '+15% Net Shot (Indonesia style)'
    );
    expect(formatDifferentialBadge(meta, 'id')).toBe(
      '+15% Netting (gaya Indonesia)'
    );
    expect(formatDifferentialBadge(meta, 'ms')).toBe(
      '+15% Jaring (gaya Indonesia)'
    );
    expect(formatDifferentialBadge(meta, 'th')).toBe(
      '+15% หน้าเน็ต (สไตล์อินโดนีเซีย)'
    );

    // Invalid language falls back to EN
    expect(formatDifferentialBadge(meta, 'zz' as Language)).toBe(
      '+15% Net Shot (Indonesia style)'
    );
  });

  it('falls back safely to EN for invalid language codes and interpolates params as plain text', () => {
    expect(t('coaching.proPick', 'invalid' as Language, { pct: 72 })).toBe(
      'Pro Pick 72%'
    );
    expect(t('coaching.winPct', 'id', { pct: 68 })).toBe('Menang 68%');
    expect(t('coaching.winPct', 'th', { pct: 64 })).toBe('โอกาสชนะ 64%');
    expect(t('drills.volumeSets', 'en', { volume: 20, sets: 3 })).toBe(
      '20 shuttles × 3 sets'
    );
    // Missing param leaves placeholder intact without throwing
    expect(t('coaching.proPick', 'en')).toBe('Pro Pick {pct}%');
    // Unknown key never throws
    expect(t('nonexistent.key' as TranslationKey, 'en')).toBe(
      'nonexistent.key'
    );
  });

  it('localizes all 4 offline status states cleanly', () => {
    expect(getOfflineStatusLabel('warming', 'en')).toBe('Loading Coach…');
    expect(getOfflineStatusLabel('ready', 'en')).toBe('Offline Ready');
    expect(getOfflineStatusLabel('offline', 'en')).toBe('Offline Mode');
    expect(getOfflineStatusLabel('preview', 'en')).toBe('Quick Coach');

    for (const lang of LANGUAGES) {
      expect(getOfflineStatusLabel('warming', lang).length).toBeGreaterThan(0);
      expect(getOfflineStatusLabel('ready', lang).length).toBeGreaterThan(0);
      expect(getOfflineStatusLabel('offline', lang).length).toBeGreaterThan(0);
      expect(getOfflineStatusLabel('preview', lang).length).toBeGreaterThan(0);
    }
  });

  it('interpolates all dock.* keys cleanly across EN, ID, MS, and TH with zero leftover tokens or jargon', () => {
    for (const lang of LANGUAGES) {
      const shotProgress = t('dock.shotProgress', lang, {
        current: 2,
        total: 4,
      });
      const drillSummary = t('dock.drillFeedSummary', lang, {
        stroke: 'Smash',
      });
      const hitsCount = t('dock.hitsCount', lang, { count: 3 });
      const activeBadge = t('dock.activeBadge', lang);

      for (const value of [shotProgress, drillSummary, hitsCount, activeBadge]) {
        expect(value.trim().length).toBeGreaterThan(0);
        expect(value).not.toMatch(/\{[^}]+\}/);
        const lower = value.toLowerCase();
        for (const forbidden of FORBIDDEN_JARGON) {
          expect(lower.includes(forbidden.toLowerCase())).toBe(false);
        }
      }

      expect(shotProgress).toContain('2/4');
      expect(drillSummary).toContain('Smash');
      expect(hitsCount).toContain('3');
    }
  });

  it('defines plain-language video.wakingUp across EN, ID, MS, and TH with zero forbidden jargon', () => {
    expect(t('video.wakingUp', 'en')).toBe('Waking up cloud analyzer…');
    expect(t('video.wakingUp', 'id')).toBe('Menyiapkan penganalisis video…');
    expect(t('video.wakingUp', 'ms')).toBe('Menyediakan penganalisis video…');
    expect(t('video.wakingUp', 'th')).toBe('กำลังเปิดระบบวิเคราะห์วิดีโอ…');

    for (const lang of LANGUAGES) {
      const value = t('video.wakingUp', lang);
      expect(value.trim().length).toBeGreaterThan(0);
      const lower = value.toLowerCase();
      for (const forbidden of FORBIDDEN_JARGON) {
        expect(lower.includes(forbidden.toLowerCase())).toBe(false);
      }
    }
  });
});
