import { useRef, type PointerEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Navigation,
  Sparkles,
} from 'lucide-react';
import type { ActiveRank } from '../hooks/useTacticalBoard';
import {
  OFFLINE_STATUS_META,
  type OfflineStatusState,
} from '../hooks/useOfflineStatus';
import type { Language, TacticalRecommendation } from '../types/tactical';
import { getConfidenceColor } from '../utils/bezierPath';

export interface CoachingPeekBarProps {
  recommendation: TacticalRecommendation | null;
  activeRank: ActiveRank;
  language: Language;
  isExpanded: boolean;
  offlineState?: OfflineStatusState;
  latencyMs?: number | null;
  onToggleExpand: () => void;
  onSelectRank: (rank: ActiveRank) => void;
}

export function CoachingPeekBar({
  recommendation,
  activeRank,
  language,
  isExpanded,
  offlineState = 'preview',
  latencyMs = null,
  onToggleExpand,
  onSelectRank,
}: CoachingPeekBarProps) {
  const dragStartY = useRef<number | null>(null);

  const handleDragPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStartY.current = e.clientY;
  };

  const handleDragPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const deltaY = e.clientY - dragStartY.current;
    dragStartY.current = null;
    if (deltaY < -28 && !isExpanded) {
      onToggleExpand();
    } else if (deltaY > 28 && isExpanded) {
      onToggleExpand();
    }
  };

  if (!recommendation) {
    return (
      <section
        data-testid="coaching-peek-bar"
        aria-label="Tactical Coaching Advice"
        className="shrink-0 z-20 w-full border-t border-slate-800 bg-slate-900/95 px-4 pb-[env(safe-area-inset-bottom)] text-slate-100 backdrop-blur"
      >
        <div className="min-h-[64px] flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Tap court to position players</p>
            <p className="truncate text-xs text-slate-300">
              Drag My Position (near court) and Opponent (far court), or tap
              anywhere in their half-court for instant shot advice.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const candidates = [recommendation.primary, ...recommendation.alternatives];
  const activeCandidate =
    candidates.find((c) => c.rank === activeRank) ?? recommendation.primary;
  const activeColor = getConfidenceColor(activeCandidate.win_prob);
  const activeWinPct = Math.round(activeCandidate.win_prob * 100);
  const activeCue =
    activeCandidate.tactical_cue[language] ?? activeCandidate.tactical_cue.en;
  const statusMeta = OFFLINE_STATUS_META[offlineState];
  const hasLatency = latencyMs !== null && Number.isFinite(latencyMs);

  const renderPeekHeaderButton = (expandedView: boolean) => (
    <button
      type="button"
      onClick={onToggleExpand}
      aria-expanded={expandedView}
      aria-label={
        expandedView ? 'Collapse coaching drawer' : 'Expand coaching drawer'
      }
      className="flex h-16 w-full items-center gap-3 px-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FACC15]"
    >
      <span
        className="inline-flex min-w-[54px] items-center justify-center rounded-lg px-2 py-1 text-xl font-semibold tabular-nums text-slate-950"
        style={{ backgroundColor: activeColor }}
      >
        {activeWinPct}%
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold capitalize text-white">
            {activeCandidate.stroke_name}
          </span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-xs font-semibold text-slate-300">
            Zone {activeCandidate.landing_zone}
          </span>
        </div>
        <p className="truncate text-sm text-slate-300">{activeCue}</p>
      </div>

      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-200">
        {expandedView ? (
          <ChevronDown className="h-5 w-5" aria-hidden="true" />
        ) : (
          <ChevronUp className="h-5 w-5" aria-hidden="true" />
        )}
      </span>
    </button>
  );

  return (
    <>
      {/* Row 4 Collapsed Bar (always in normal flex flow to prevent Row 3 court jump) */}
      <section
        data-testid="coaching-peek-bar"
        aria-label="Tactical Coaching Advice"
        aria-hidden={isExpanded || undefined}
        className="shrink-0 z-20 w-full border-t border-slate-800 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] text-slate-100 shadow-2xl backdrop-blur"
      >
        {!isExpanded ? (
          <div
            data-testid="coaching-drag-handle"
            onPointerDown={handleDragPointerDown}
            onPointerUp={handleDragPointerUp}
            className="touch-none flex w-full cursor-grab items-center justify-center pt-2 pb-1"
          >
            <span
              aria-hidden="true"
              className="h-1 w-10 rounded-full bg-slate-600"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="flex w-full items-center justify-center pt-2 pb-1"
          >
            <span className="h-1 w-10 rounded-full bg-slate-600" />
          </div>
        )}
        {renderPeekHeaderButton(false)}
      </section>

      {/* Expanded z-30 Overlay Sheet + Tap-Outside Scrim */}
      {isExpanded && (
        <>
          <div
            data-testid="coaching-drawer-scrim"
            aria-hidden="true"
            onClick={onToggleExpand}
            className="fixed inset-0 z-30 bg-slate-950/60"
          />
          <section
            role="region"
            aria-label="Expanded Tactical Coaching Advice"
            className="fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-slate-800 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] text-slate-100 shadow-2xl backdrop-blur"
          >
            <div
              data-testid="coaching-drag-handle"
              onPointerDown={handleDragPointerDown}
              onPointerUp={handleDragPointerUp}
              className="touch-none flex w-full cursor-grab items-center justify-center pt-2 pb-1"
            >
              <span
                aria-hidden="true"
                className="h-1 w-10 rounded-full bg-slate-600"
              />
            </div>

            {renderPeekHeaderButton(true)}

            <div
              data-testid="coaching-drawer-content"
              className="max-h-[65dvh] overflow-y-auto border-t border-slate-800 px-4 py-3 space-y-3"
            >
              {/* Tactical & Engine Status Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="inference-latency-pill"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${statusMeta.pillClass}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`}
                  />
                  <span>{statusMeta.label}</span>
                  {hasLatency && <span>· {Math.round(latencyMs)} ms</span>}
                </span>
                {recommendation.differential_badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FACC15]/15 px-2.5 py-1 text-xs font-semibold text-[#FACC15] border border-[#FACC15]/40">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {recommendation.differential_badge}
                  </span>
                )}
                {activeCandidate.has_margin_warning && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-semibold text-[#F59E0B] border border-[#F59E0B]/40">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Tight Line Margin
                  </span>
                )}
                {activeCandidate.is_defensive_recovery && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F97316]/15 px-2.5 py-1 text-xs font-semibold text-[#F97316] border border-[#F97316]/40">
                    <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                    Recover to T-Point
                  </span>
                )}
              </div>

              {/* Top-3 Ranked Candidate Cards */}
              <div className="space-y-2">
                {candidates.map((candidate) => {
                  const isSelected = candidate.rank === activeCandidate.rank;
                  const badgeColor = getConfidenceColor(candidate.win_prob);
                  const winPct = Math.round(candidate.win_prob * 100);
                  const shotPct = Math.round(candidate.classifier_prob * 100);
                  const cue =
                    candidate.tactical_cue[language] ?? candidate.tactical_cue.en;

                  return (
                    <button
                      key={candidate.rank}
                      type="button"
                      data-testid={`candidate-card-${candidate.rank}`}
                      onClick={() => onSelectRank(candidate.rank as ActiveRank)}
                      className={`w-full rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                        isSelected
                          ? 'border-[#FACC15] bg-slate-800/90'
                          : 'border-slate-800 bg-slate-950/60 hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-400">
                            #{candidate.rank}
                          </span>
                          <span className="text-sm font-semibold capitalize text-white">
                            {candidate.stroke_name}
                          </span>
                          <span className="text-xs text-slate-400">
                            Zone {candidate.landing_zone}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums text-xs font-semibold">
                          <span className="text-slate-400">Shot {shotPct}%</span>
                          <span
                            className="rounded px-2 py-0.5 text-slate-950"
                            style={{ backgroundColor: badgeColor }}
                          >
                            Win {winPct}%
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-slate-300">{cue}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
