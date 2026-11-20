import { CORE_CLASSES } from '../config/policyConfig';
import type { Language } from '../types/tactical';
import {
  getTopWeaknesses,
  type WeaknessHotspot,
  type WeaknessProfile,
} from './weaknessProfiler';

export interface DrillWeekSession {
  id: string;
  targetStrokeCode: number;
  targetStrokeLabel: string;
  targetZone: number;
  shuttleVolume: number;
  sets: number;
  recoveryCue: string;
  audioCallout: string;
  loggedCount: number;
}

export interface DrillWeekPlan {
  week: number;
  focusTitle: string;
  sessions: DrillWeekSession[];
}

export interface DrillPlan {
  totalWeeks: 2 | 3 | 4;
  language: Language;
  usedDefaults: boolean;
  hotspots: WeaknessHotspot[];
  weeks: DrillWeekPlan[];
}

export interface DrillPlanOptions {
  weeks?: 2 | 3 | 4;
  language?: Language;
}

const DEFAULT_BWF_WEAKNESSES: ReadonlyArray<[number, number]> = [
  [2, 8], // Rearcourt Clear
  [1, 1], // Forecourt Drop
  [7, 5], // Midcourt Defense
];

const WEEK_FOCUS_TITLES: ReadonlyArray<string> = [
  'Base Footwork & Split-Step',
  'Controlled Multi-Shuttle Placement',
  'High-Tempo Pressure & Recovery',
  'Match-Pace T-Recovery & Deception',
];

const PROGRESSIVE_RECOVERY_CUES: ReadonlyArray<string> = [
  'Split-step on contact, recover smoothly to T-point.',
  'Push off landing foot immediately back to central T.',
  'Fast 2-step chasse recovery before next shuttle feed.',
  'Explosive split-step & T-recovery under match tempo.',
];

const AUDIO_CALLOUTS_BY_STROKE: Record<number, Record<Language, string>> = {
  0: {
    en: 'Explosive smash',
    id: 'Smash cepat',
    ms: 'Smes padu',
    th: 'ตบหนัก',
  },
  1: {
    en: 'Sharp drop zone',
    id: 'Drop tajam',
    ms: 'Drop tajam',
    th: 'ตบหยอดคม',
  },
  2: {
    en: 'Deep rear clear',
    id: 'Lob dalam belakang',
    ms: 'Clear dalam belakang',
    th: 'โยนลึกหลัง',
  },
  3: {
    en: 'Flat drive rally',
    id: 'Drive cepat datar',
    ms: 'Drive laju',
    th: 'ดาดเร็ว',
  },
  4: {
    en: 'Tight net shot',
    id: 'Netting tipis',
    ms: 'Jaring rapat',
    th: 'หยอดหน้าเน็ต',
  },
  5: {
    en: 'High defensive lift',
    id: 'Angkat bola tinggi',
    ms: 'Angkat tinggi',
    th: 'งัดโด่งลึก',
  },
  6: {
    en: 'Fast net push',
    id: 'Dorong net cepat',
    ms: 'Tolak jaring laju',
    th: 'ดันหน้าเน็ต',
  },
  7: {
    en: 'Block to net',
    id: 'Blok ke net',
    ms: 'Sekat ke jaring',
    th: 'รับบล็อกเน็ต',
  },
  8: {
    en: 'Low short serve',
    id: 'Servis pendek rendah',
    ms: 'Servis pendek rendah',
    th: 'เสิร์ฟสั้นต่ำ',
  },
  9: {
    en: 'Deep flick serve',
    id: 'Servis flick dalam',
    ms: 'Servis flick jauh',
    th: 'เสิร์ฟฟลิกลึก',
  },
};

function clampWeeks(weeks: number | undefined): 2 | 3 | 4 {
  if (weeks === undefined || !Number.isFinite(weeks)) return 3;
  const rounded = Math.round(weeks);
  if (rounded <= 2) return 2;
  if (rounded >= 4) return 4;
  return 3;
}

function getAudioCallout(strokeCode: number, language: Language): string {
  const map = AUDIO_CALLOUTS_BY_STROKE[strokeCode] ?? AUDIO_CALLOUTS_BY_STROKE[2];
  return map[language] ?? map.en;
}

export function generateDrillPlan(
  profile: WeaknessProfile,
  options: DrillPlanOptions = {}
): DrillPlan {
  const totalWeeks = clampWeeks(options.weeks);
  const language: Language = options.language ?? 'en';

  const loggedHotspots = getTopWeaknesses(profile, 3);
  const usedDefaults = loggedHotspots.length === 0;
  const hotspots: WeaknessHotspot[] = [...loggedHotspots];

  for (const [strokeCode, zone] of DEFAULT_BWF_WEAKNESSES) {
    if (hotspots.length >= 3) break;
    const alreadyPresent = hotspots.some(
      (h) => h.strokeCode === strokeCode && h.zone === zone
    );
    if (!alreadyPresent) {
      hotspots.push({
        strokeCode,
        strokeLabel: CORE_CLASSES[String(strokeCode)] ?? `stroke ${strokeCode}`,
        zone,
        count: 0,
      });
    }
  }

  const weeks: DrillWeekPlan[] = [];
  for (let w = 1; w <= totalWeeks; w += 1) {
    const shuttleVolume = 12 + (w - 1) * 4;
    const sets = w >= 3 ? 4 : 3;
    const recoveryCue =
      PROGRESSIVE_RECOVERY_CUES[w - 1] ?? PROGRESSIVE_RECOVERY_CUES[0];
    const focusTitle = WEEK_FOCUS_TITLES[w - 1] ?? WEEK_FOCUS_TITLES[0];

    const sessions: DrillWeekSession[] = hotspots.map((spot, idx) => ({
      id: `w${w}-s${idx + 1}-${spot.strokeCode}-${spot.zone}`,
      targetStrokeCode: spot.strokeCode,
      targetStrokeLabel: spot.strokeLabel,
      targetZone: spot.zone,
      shuttleVolume,
      sets,
      recoveryCue,
      audioCallout: getAudioCallout(spot.strokeCode, language),
      loggedCount: spot.count,
    }));

    weeks.push({
      week: w,
      focusTitle,
      sessions,
    });
  }

  return {
    totalWeeks,
    language,
    usedDefaults,
    hotspots,
    weeks,
  };
}
