import { describe, expect, it } from 'vitest';
import type { OfflineStatusState } from '../hooks/useOfflineStatus';
import {
  CHROME_TOKENS,
  COURT_PALETTE,
  getChromeTokens,
  getCourtPalette,
  getOfflinePillClass,
} from './themeTokens';

describe('themeTokens', () => {
  it('returns the BWF Broadcast Arena palette for green theme', () => {
    const palette = getCourtPalette('green');
    expect(palette.runoff).toBe('#1E293B');
    expect(palette.surface).toBe('#0D6E5B');
    expect(palette.meFill).toBe('#F59E0B');
    expect(palette.meText).toBe('#0F172A');
    expect(palette.oppFill).toBe('#1D4ED8');
    expect(palette.oppText).toBe('#FFFFFF');
  });

  it('returns the Night-Arena Deep Emerald palette for dark theme', () => {
    const palette = getCourtPalette('dark');
    expect(palette.runoff).toBe('#020617');
    expect(palette.surface).toBe('#0A3D36');
    expect(palette.oppFill).toBe('#2563EB');
    expect(palette.meFill).toBe('#F59E0B');
  });

  it('safely falls back to the green palette and chrome tokens for unknown or missing themes', () => {
    expect(getCourtPalette('neon')).toBe(COURT_PALETTE.green);
    expect(getCourtPalette(undefined)).toBe(COURT_PALETTE.green);
    expect(getChromeTokens('neon')).toBe(CHROME_TOKENS.green);
    expect(getChromeTokens(undefined)).toBe(CHROME_TOKENS.green);
  });

  it('contains zero neon-yellow #FACC15 tokens across court and chrome palettes', () => {
    const serialized = JSON.stringify({ COURT_PALETTE, CHROME_TOKENS }).toUpperCase();
    expect(serialized).not.toContain('#FACC15');
  });

  it('returns theme-appropriate contrast classes for offline status pills', () => {
    expect(getOfflinePillClass('ready', 'green')).toContain('text-emerald-800');
    expect(getOfflinePillClass('offline', 'green')).toContain('text-emerald-800');
    expect(getOfflinePillClass('warming', 'green')).toContain('text-amber-900');
    expect(getOfflinePillClass('preview', 'green')).toContain('text-slate-700');

    expect(getOfflinePillClass('ready', 'dark')).toContain('text-emerald-300');
    expect(getOfflinePillClass('offline', 'dark')).toContain('text-emerald-300');
    expect(getOfflinePillClass('warming', 'dark')).toContain('text-amber-300');
    expect(getOfflinePillClass('preview', 'dark')).toContain('text-slate-300');

    expect(
      getOfflinePillClass('unknown' as OfflineStatusState, 'invalid')
    ).toContain('text-slate-700');
  });
});
