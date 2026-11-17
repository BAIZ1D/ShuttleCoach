import { useEffect } from 'react';
import { X, Zap } from 'lucide-react';
import { STROKE_OPTIONS } from '../config/policyConfig';

export interface RadialStrokeWheelProps {
  isOpen: boolean;
  selectedCode: number;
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
 * Radial quick-wheel overlay for selecting the 10 core BWF incoming strokes (0..9)
 * plus Serve Start (10, setting ball_round = 1).
 */
export function RadialStrokeWheel({
  isOpen,
  selectedCode,
  onSelect,
  onClose,
}: RadialStrokeWheelProps) {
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
  const wheelSize = 328;
  const center = wheelSize / 2;
  const radius = 118;

  const handleSelect = (code: number) => {
    onSelect(code);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Incoming Stroke"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col items-center gap-4 rounded-3xl border border-slate-700/80 bg-slate-900/95 p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between px-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Incoming Shot
            </p>
            <h2 className="text-base font-semibold text-white">
              Select Stroke
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stroke selector"
            className="flex min-w-[48px] min-h-[48px] items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-200 transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Radial 10-stroke ring + center Serve Start hub */}
        <div
          className="relative select-none"
          style={{ width: `${wheelSize}px`, height: `${wheelSize}px` }}
        >
          {/* Subtle radial guide ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border border-dashed border-slate-700/70"
            style={{
              width: `${radius * 2}px`,
              height: `${radius * 2}px`,
              left: `${center - radius}px`,
              top: `${center - radius}px`,
            }}
          />

          {coreStrokes.map((option, index) => {
            const angle =
              (index / coreStrokes.length) * Math.PI * 2 - Math.PI / 2;
            const x = center + radius * Math.cos(angle);
            const y = center + radius * Math.sin(angle);
            const isSelected = selectedCode === option.code;

            return (
              <button
                key={option.code}
                type="button"
                data-testid={`stroke-option-${option.code}`}
                aria-pressed={isSelected}
                onClick={() => handleSelect(option.code)}
                style={{
                  left: `${x}px`,
                  top: `${y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute flex min-w-[48px] min-h-[48px] max-w-[76px] items-center justify-center rounded-2xl px-2 py-1 text-center text-xs font-semibold leading-tight shadow-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                  isSelected
                    ? 'bg-[#FACC15] text-slate-950 ring-2 ring-white'
                    : 'border border-slate-700 bg-slate-800/95 text-slate-100 hover:border-slate-500 hover:bg-slate-700'
                }`}
              >
                {formatStrokeLabel(option.label)}
              </button>
            );
          })}

          {serveStartOption && (
            <button
              type="button"
              data-testid="stroke-option-10"
              aria-pressed={selectedCode === 10}
              onClick={() => handleSelect(10)}
              style={{
                left: `${center}px`,
                top: `${center}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute flex min-w-[48px] min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 text-center text-xs font-semibold leading-tight shadow-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                selectedCode === 10
                  ? 'bg-[#FACC15] text-slate-950 ring-2 ring-white'
                  : 'border border-amber-400/50 bg-slate-800 text-amber-300 hover:bg-slate-700'
              }`}
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              <span>{formatStrokeLabel(serveStartOption.label)}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
