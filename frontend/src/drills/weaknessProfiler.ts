import { CORE_CLASSES } from '../config/policyConfig';

export const WEAKNESS_STORAGE_KEY = 'shuttlecoach_weakness_profile_v2';
const MAX_STORAGE_BYTES = 65_536;
const MAX_CELL_COUNT = 1_000_000;
const CELL_KEY_PATTERN = /^([0-9]):([1-9])$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type WeaknessReason = 'low_win_prob' | 'defensive_recovery';

export interface WeaknessHotspot {
  strokeCode: number;
  strokeLabel: string;
  zone: number;
  count: number;
}

export interface WeaknessProfile {
  version: 2;
  totalLogged: number;
  counts: Record<string, number>;
  updatedAt: string;
}

function createEmptyProfile(): WeaknessProfile {
  return {
    version: 2,
    totalLogged: 0,
    counts: {},
    updatedAt: new Date().toISOString(),
  };
}

function normalizeStrokeCode(strokeCode: number): number {
  if (!Number.isFinite(strokeCode)) return 2;
  const rounded = Math.round(strokeCode);
  if (rounded === 10) return 8;
  return Math.min(Math.max(rounded, 0), 9);
}

function normalizeZone(zone: number): number {
  if (!Number.isFinite(zone)) return 5;
  return Math.min(Math.max(Math.round(zone), 1), 9);
}

export function sanitizeProfile(raw: unknown): WeaknessProfile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyProfile();
  }

  const candidate = raw as Record<string, unknown>;
  const rawCounts = candidate.counts;
  if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts)) {
    return createEmptyProfile();
  }

  const sanitizedCounts: Record<string, number> = {};
  let totalLogged = 0;

  for (const key of Object.keys(rawCounts)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (!CELL_KEY_PATTERN.test(key)) continue;

    const val = (rawCounts as Record<string, unknown>)[key];
    if (
      typeof val === 'number' &&
      Number.isFinite(val) &&
      Number.isInteger(val) &&
      val > 0
    ) {
      const clamped = Math.min(val, MAX_CELL_COUNT);
      sanitizedCounts[key] = clamped;
      totalLogged += clamped;
    }
  }

  const updatedAt =
    typeof candidate.updatedAt === 'string' && candidate.updatedAt.length <= 64
      ? candidate.updatedAt
      : new Date().toISOString();

  return {
    version: 2,
    totalLogged,
    counts: sanitizedCounts,
    updatedAt,
  };
}

export function loadWeaknessProfile(): WeaknessProfile {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyProfile();
    }
    const raw = window.localStorage.getItem(WEAKNESS_STORAGE_KEY);
    if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_STORAGE_BYTES) {
      return createEmptyProfile();
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeProfile(parsed);
  } catch {
    return createEmptyProfile();
  }
}

function persistProfile(profile: WeaknessProfile): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(WEAKNESS_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function recordWeakness(
  strokeCode: number,
  zone: number,
  _reason?: WeaknessReason
): WeaknessProfile {
  const current = loadWeaknessProfile();
  const s = normalizeStrokeCode(strokeCode);
  const z = normalizeZone(zone);
  const key = `${s}:${z}`;

  const nextCounts: Record<string, number> = { ...current.counts };
  const prev = Object.prototype.hasOwnProperty.call(nextCounts, key)
    ? nextCounts[key]
    : 0;
  nextCounts[key] = Math.min(prev + 1, MAX_CELL_COUNT);

  let totalLogged = 0;
  for (const k of Object.keys(nextCounts)) {
    totalLogged += nextCounts[k];
  }

  const nextProfile: WeaknessProfile = {
    version: 2,
    totalLogged,
    counts: nextCounts,
    updatedAt: new Date().toISOString(),
  };

  persistProfile(nextProfile);
  return nextProfile;
}

export function resetWeaknessProfile(): WeaknessProfile {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(WEAKNESS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return createEmptyProfile();
}

export function getTopWeaknesses(
  profile: WeaknessProfile,
  limit = 3
): WeaknessHotspot[] {
  const safeLimit = Math.max(1, Math.min(Math.round(limit), 20));
  const hotspots: WeaknessHotspot[] = [];

  for (const key of Object.keys(profile.counts)) {
    const match = CELL_KEY_PATTERN.exec(key);
    if (!match) continue;
    const strokeCode = Number(match[1]);
    const zone = Number(match[2]);
    const count = profile.counts[key];
    if (!Number.isFinite(count) || count <= 0) continue;

    hotspots.push({
      strokeCode,
      strokeLabel: CORE_CLASSES[String(strokeCode)] ?? `stroke ${strokeCode}`,
      zone,
      count,
    });
  }

  hotspots.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (a.strokeCode !== b.strokeCode) return a.strokeCode - b.strokeCode;
    return a.zone - b.zone;
  });

  return hotspots.slice(0, safeLimit);
}
