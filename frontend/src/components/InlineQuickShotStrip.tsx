import { useEffect, useRef } from 'react';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { CourtTheme, Language } from '../types/tactical';
import { getChromeTokens } from '../utils/themeTokens';

/**
 * Live-match frequency ordering for the 11 incoming BWF strokes:
 * Smash, Clear, Drop, Net Shot, Lob, Drive, Serve Start, Push/Rush,
 * Defensive Shot, Short Service, Long Service.
 */
export const QUICK_SHOT_ORDER: readonly number[] = [
  0, 2, 1, 4, 5, 3, 10, 6, 7, 8, 9,
];

export interface InlineQuickShotStripProps {
  selectedCode: number;
  theme: CourtTheme;
  language: Language;
  onSelect: (code: number) => void;
}

export function InlineQuickShotStrip({
  selectedCode,
  theme,
  language,
  onSelect,
}: InlineQuickShotStripProps) {
  const chrome = getChromeTokens(theme);
  const actionPillHover =
    theme === 'dark' ? 'hover:bg-slate-800' : 'hover:bg-stone-100';
  const chipRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeEl = chipRefs.current[selectedCode];
    if (typeof activeEl?.scrollIntoView === 'function') {
      activeEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedCode]);

  return (
    <div
      data-testid="inline-shot-strip"
      role="group"
      aria-label={t('action.quickShotStripAria', language)}
      className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar py-1"
    >
      {QUICK_SHOT_ORDER.map((code) => {
        const isSelected = selectedCode === code;
        const stateClasses = isSelected
          ? `border-transparent ${chrome.accentSolid}`
          : code === 10
            ? chrome.goldSoft
            : `${chrome.surfacePill} ${actionPillHover}`;

        return (
          <button
            key={code}
            ref={(el) => {
              chipRefs.current[code] = el;
            }}
            type="button"
            data-testid={`inline-shot-chip-${code}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(code)}
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-semibold shadow-sm transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${stateClasses}`}
          >
            {getLocalizedStrokeName(code, language)}
          </button>
        );
      })}
    </div>
  );
}
