import { useEffect } from 'react';
import { X, Zap } from 'lucide-react';
import { STROKE_OPTIONS } from '../config/policyConfig';
import type { CourtTheme } from '../types/tactical';
import { getChromeTokens } from '../utils/themeTokens';

export interface RadialStrokeWheelProps {
  isOpen: boolean;
  selectedCode: number;
  theme?: CourtTheme;
  onSelect: (code: number) => void;
  onClose: () => void;
}

function formatStrokeLabel(raw: string): string {
  return raw
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Responsive bottom-sheet selector for the 10 core BWF incoming strokes (0..9)
 * in a 2-column grid plus a full-width Serve Start (10, setting ball_round = 1) button.
 */
export function RadialStrokeWheel({
  isOpen,
  selectedCode,
  theme = 'green',
  onSelect,
  onClose,
}: RadialStrokeWheelProps) {
  const chrome = getChromeTokens(theme);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const coreStrokes = STROKE_OPTIONS.filter((opt) => opt.code !== 10);
  const serveStartOption = STROKE_OPTIONS.find((opt) => opt.code === 10);

  const handleSelect = (code: number) => {
    onSelect(code);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Incoming Stroke"
      className={`fixed inset-0 z-50 flex items-end justify-center backdrop-blur-sm ${chrome.scrim}`}
      onClick={onClose}
    >
      <div
        data-testid="stroke-sheet-panel"
        className={`w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-x p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4 ${chrome.surfaceSheet}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between px-1">
          <div>
            <p
              className={`text-xs font-semibold uppercase tracking-wider ${chrome.textMuted}`}
            >
              Incoming Shot
            </p>
            <h2 className={`text-base font-semibold ${chrome.textPrimary}`}>
              Select Stroke
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stroke selector"
            className={`flex min-w-[48px] min-h-[48px] items-center justify-center rounded-full border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 2-column responsive grid for the 10 core BWF strokes */}
        <div data-testid="stroke-grid" className="grid grid-cols-2 gap-2">
          {coreStrokes.map((stroke) => {
            const isSelected = selectedCode === stroke.code;

            return (
              <button
                key={stroke.code}
                type="button"
                data-testid={`stroke-option-${stroke.code}`}
                aria-pressed={isSelected}
                onClick={() => handleSelect(stroke.code)}
                className={`flex min-h-[48px] min-w-[48px] w-full items-center justify-center rounded-xl border px-3 py-2 text-center text-xs font-semibold leading-tight shadow-sm transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                  isSelected
                    ? `border-transparent ${chrome.accentSolid}`
                    : chrome.surfaceControl
                }`}
              >
                {formatStrokeLabel(stroke.label)}
              </button>
            );
          })}
        </div>

        {serveStartOption && (
          <button
            type="button"
            data-testid="stroke-option-10"
            aria-pressed={selectedCode === 10}
            onClick={() => handleSelect(10)}
            className={`w-full min-h-[48px] min-w-[48px] rounded-xl border-2 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
              selectedCode === 10
                ? `border-transparent ${chrome.accentSolid}`
                : chrome.goldSoft
            }`}
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span>{formatStrokeLabel(serveStartOption.label)}</span>
          </button>
        )}
      </div>
    </div>
  );
}
