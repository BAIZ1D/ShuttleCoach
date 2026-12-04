import type { CourtTheme } from '../types/tactical';
import type { OfflineStatusState } from '../hooks/useOfflineStatus';

export interface CourtPalette {
  readonly runoff: string;
  readonly surface: string;
  readonly alleyDim: string;
  readonly lineWhite: string;
  readonly doublesLineOpacity: number;
  readonly gridLine: string;
  readonly zoneLabel: string;
  readonly zoneLabelActive: string;
  readonly zoneHalo: string;
  readonly activeZoneStroke: string;
  readonly netTape: string;
  readonly netMeshBand: string;
  readonly netMeshLine: string;
  readonly netPostFill: string;
  readonly netPostRing: string;
  readonly meFill: string;
  readonly meText: string;
  readonly oppFill: string;
  readonly oppText: string;
  readonly puckRing: string;
  readonly puckShadow: string;
}

export interface ChromeTokens {
  readonly appBg: string;
  readonly surfaceBar: string;
  readonly surfacePill: string;
  readonly surfaceSheet: string;
  readonly surfaceCard: string;
  readonly surfaceCardHover: string;
  readonly surfaceCardActive: string;
  readonly surfaceSubtle: string;
  readonly surfaceControl: string;
  readonly surfaceInput: string;
  readonly divider: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;
  readonly handlePill: string;
  readonly scrim: string;
  readonly statusDotRing: string;
  readonly accentSolid: string;
  readonly accentSoft: string;
  readonly goldSoft: string;
  readonly goldBadge: string;
  readonly warningBadge: string;
  readonly recoveryBadge: string;
  readonly focusRing: string;
  readonly toastSurface: string;
  readonly toastBadge: string;
  readonly dangerSoft: string;
  readonly updateBanner: string;
}

export const COURT_PALETTE: Record<CourtTheme, CourtPalette> = {
  green: {
    runoff: '#1E293B',
    surface: '#0D6E5B',
    alleyDim: 'rgba(2, 6, 23, 0.26)',
    lineWhite: '#FFFFFF',
    doublesLineOpacity: 0.88,
    gridLine: 'rgba(255, 255, 255, 0.34)',
    zoneLabel: 'rgba(255, 255, 255, 0.78)',
    zoneLabelActive: '#FFFFFF',
    zoneHalo: 'rgba(2, 6, 23, 0.48)',
    activeZoneStroke: 'rgba(255, 255, 255, 0.72)',
    netTape: '#FFFFFF',
    netMeshBand: 'rgba(2, 6, 23, 0.48)',
    netMeshLine: 'rgba(255, 255, 255, 0.28)',
    netPostFill: '#334155',
    netPostRing: '#94A3B8',
    meFill: '#F59E0B',
    meText: '#0F172A',
    oppFill: '#1D4ED8',
    oppText: '#FFFFFF',
    puckRing: '#FFFFFF',
    puckShadow: 'rgba(2, 6, 23, 0.36)',
  },
  dark: {
    runoff: '#020617',
    surface: '#0A3D36',
    alleyDim: 'rgba(2, 6, 23, 0.38)',
    lineWhite: '#F1F5F9',
    doublesLineOpacity: 0.82,
    gridLine: 'rgba(241, 245, 249, 0.28)',
    zoneLabel: 'rgba(241, 245, 249, 0.68)',
    zoneLabelActive: '#F8FAFC',
    zoneHalo: 'rgba(2, 6, 23, 0.55)',
    activeZoneStroke: 'rgba(241, 245, 249, 0.65)',
    netTape: '#E2E8F0',
    netMeshBand: 'rgba(2, 6, 23, 0.58)',
    netMeshLine: 'rgba(226, 232, 240, 0.22)',
    netPostFill: '#1E293B',
    netPostRing: '#64748B',
    meFill: '#F59E0B',
    meText: '#0F172A',
    oppFill: '#2563EB',
    oppText: '#FFFFFF',
    puckRing: '#F8FAFC',
    puckShadow: 'rgba(2, 6, 23, 0.5)',
  },
};

export const CHROME_TOKENS: Record<CourtTheme, ChromeTokens> = {
  green: {
    appBg: 'bg-[#1E293B]',
    surfaceBar: 'border-stone-300 bg-stone-50/95 text-slate-900',
    surfacePill: 'border-stone-300/90 bg-stone-50/95 text-slate-900',
    surfaceSheet: 'border-stone-300 bg-stone-50/95 text-slate-900',
    surfaceCard: 'border-stone-200 bg-white',
    surfaceCardHover: 'hover:bg-stone-100',
    surfaceCardActive: 'border-emerald-700 bg-emerald-50',
    surfaceSubtle: 'bg-stone-200/80 text-slate-800',
    surfaceControl:
      'border-stone-300 bg-stone-100 text-slate-800 hover:bg-stone-200',
    surfaceInput: 'border-stone-300 bg-white text-slate-900',
    divider: 'border-stone-200',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-600',
    handlePill: 'bg-stone-400',
    scrim: 'bg-slate-950/45',
    statusDotRing: 'ring-stone-50',
    accentSolid: 'bg-emerald-700 text-white shadow',
    accentSoft:
      'border-emerald-700/50 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
    goldSoft:
      'border-amber-600/45 bg-amber-50 text-amber-900 hover:bg-amber-100',
    goldBadge: 'border-amber-600/40 bg-amber-50 text-amber-900',
    warningBadge: 'border-amber-600/40 bg-amber-50 text-amber-900',
    recoveryBadge: 'border-orange-600/40 bg-orange-50 text-orange-900',
    focusRing: 'focus-visible:ring-emerald-600',
    toastSurface: 'border-emerald-700 bg-stone-50/95 text-slate-900',
    toastBadge: 'bg-emerald-700 text-white',
    dangerSoft:
      'border-red-600/45 bg-red-50 text-red-800 hover:bg-red-100',
    updateBanner: 'border-sky-600/40 bg-sky-50 text-sky-900',
  },
  dark: {
    appBg: 'bg-[#020617]',
    surfaceBar: 'border-slate-800 bg-slate-900/95 text-slate-100',
    surfacePill: 'border-slate-700/80 bg-slate-900/95 text-slate-100',
    surfaceSheet: 'border-slate-700/80 bg-slate-900/95 text-slate-100',
    surfaceCard: 'border-slate-800 bg-slate-950/60',
    surfaceCardHover: 'hover:bg-slate-800/50',
    surfaceCardActive: 'border-emerald-500 bg-slate-800/90',
    surfaceSubtle: 'bg-slate-800 text-slate-200',
    surfaceControl:
      'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700',
    surfaceInput: 'border-slate-700 bg-slate-950 text-slate-100',
    divider: 'border-slate-800',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400',
    handlePill: 'bg-slate-600',
    scrim: 'bg-slate-950/65',
    statusDotRing: 'ring-slate-900',
    accentSolid: 'bg-emerald-600 text-white shadow',
    accentSoft:
      'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20',
    goldSoft:
      'border-amber-400/45 bg-amber-400/15 text-amber-300 hover:bg-amber-400/20',
    goldBadge: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
    warningBadge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    recoveryBadge: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
    focusRing: 'focus-visible:ring-emerald-400',
    toastSurface: 'border-emerald-500 bg-slate-950/95 text-slate-100',
    toastBadge: 'bg-emerald-500/20 text-emerald-300',
    dangerSoft:
      'border-red-500/50 bg-red-500/10 text-red-400 hover:bg-red-500/20',
    updateBanner: 'border-sky-500/40 bg-sky-500/10 text-sky-200',
  },
};

const OFFLINE_PILL_CLASSES: Record<
  CourtTheme,
  Record<OfflineStatusState, string>
> = {
  green: {
    warming: 'border-amber-600/40 bg-amber-50 text-amber-900',
    ready: 'border-emerald-600/35 bg-emerald-50 text-emerald-800',
    offline: 'border-emerald-600/35 bg-emerald-50 text-emerald-800',
    preview: 'border-stone-300 bg-stone-100 text-slate-700',
  },
  dark: {
    warming: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    ready: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    offline: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    preview: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
  },
};

export function getCourtPalette(theme?: CourtTheme | string): CourtPalette {
  return COURT_PALETTE[theme as CourtTheme] ?? COURT_PALETTE.green;
}

export function getChromeTokens(theme?: CourtTheme | string): ChromeTokens {
  return CHROME_TOKENS[theme as CourtTheme] ?? CHROME_TOKENS.green;
}

export function getOfflinePillClass(
  state: OfflineStatusState,
  theme?: CourtTheme | string
): string {
  const resolvedTheme: CourtTheme = theme === 'dark' ? 'dark' : 'green';
  return (
    OFFLINE_PILL_CLASSES[resolvedTheme][state] ??
    OFFLINE_PILL_CLASSES[resolvedTheme].preview
  );
}
