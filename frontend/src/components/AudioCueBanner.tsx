import { t } from '../i18n/translations';
import type { CourtTheme, Language } from '../types/tactical';
import { getChromeTokens } from '../utils/themeTokens';

export interface AudioCueState {
  id: number;
  text: string;
  usedFallback: boolean;
}

export interface AudioCueBannerProps {
  cue: AudioCueState | null;
  theme?: CourtTheme;
  language?: Language;
}

export function AudioCueBanner({
  cue,
  theme = 'green',
  language = 'en',
}: AudioCueBannerProps) {
  if (!cue) {
    return null;
  }

  const chrome = getChromeTokens(theme);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="audio-cue-banner"
      className={`pointer-events-none fixed top-safe-toast left-1/2 z-[70] -translate-x-1/2 flex max-w-safe-toast items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-normal shadow-2xl backdrop-blur ${chrome.toastSurface}`}
    >
      <span
        className={`shrink-0 text-xs font-semibold uppercase tracking-wider ${
          theme === 'dark' ? 'text-emerald-300' : 'text-emerald-700'
        }`}
      >
        {cue.usedFallback
          ? t('audio.visualCue', language)
          : t('audio.voiceCue', language)}
      </span>
      <span className="min-w-0 line-clamp-2 font-semibold">{cue.text}</span>
    </div>
  );
}
