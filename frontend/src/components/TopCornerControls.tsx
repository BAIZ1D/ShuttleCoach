import { SlidersHorizontal } from 'lucide-react';
import {
  OFFLINE_STATUS_META,
  type OfflineStatusState,
} from '../hooks/useOfflineStatus';
import type { Persona } from '../types/tactical';

export interface TopCornerControlsProps {
  persona: Persona;
  offlineState?: OfflineStatusState;
  onSelectPersona: (persona: Persona) => void;
  onOpenSettings: () => void;
}

const PERSONAS: readonly Persona[] = ['Neutral', 'INA', 'MAS', 'THA'];

export function TopCornerControls({
  persona,
  offlineState = 'preview',
  onSelectPersona,
  onOpenSettings,
}: TopCornerControlsProps) {
  const statusMeta = OFFLINE_STATUS_META[offlineState];

  return (
    <header className="shrink-0 z-10 w-full flex items-center justify-between gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 pb-2">
      {/* Top-left Persona selector pill */}
      <div
        role="group"
        aria-label="Regional tactical persona"
        className="inline-flex min-w-0 min-h-[48px] items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/95 p-1 shadow-lg backdrop-blur"
      >
        {PERSONAS.map((item) => {
          const isSelected = persona === item;
          return (
            <button
              key={item}
              type="button"
              data-testid={`persona-pill-${item}`}
              aria-pressed={isSelected}
              onClick={() => onSelectPersona(item)}
              className={`min-h-[40px] rounded-full px-2.5 sm:px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                isSelected
                  ? 'bg-[#FACC15] text-slate-950 shadow'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Top-right Settings button */}
      <button
        type="button"
        aria-label="Open Settings"
        onClick={onOpenSettings}
        className="relative flex shrink-0 min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-lg backdrop-blur transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        <span
          data-testid="status-dot"
          data-status={offlineState}
          title={statusMeta.label}
          aria-hidden="true"
          className={`absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-slate-900 ${statusMeta.dotClass}`}
        />
      </button>
    </header>
  );
}
