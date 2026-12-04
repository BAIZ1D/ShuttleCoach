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
import {
  formatDifferentialBadge,
  getLocalizedStrokeName,
  getOfflineStatusLabel,
  t,
} from '../i18n/translations';
import type {
  CourtTheme,
  Language,
  TacticalRecommendation,
} from '../types/tactical';
import { getConfidenceColor } from '../utils/bezierPath';
import { getChromeTokens, getOfflinePillClass } from '../utils/themeTokens';
import { getZoneLabel } from '../utils/zoneLabels';

export interface CoachingPeekBarProps {
  recommendation: TacticalRecommendation | null;
  activeRank: ActiveRank;
  language: Language;
  isExpanded: boolean;
  offlineState?: OfflineStatusState;
  latencyMs?: number | null;
  theme?: CourtTheme;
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
  theme = 'green',
  onToggleExpand,
  onSelectRank,
}: CoachingPeekBarProps) {
  const dragStartY = useRef<number | null>(null);
  const chrome = getChromeTokens(theme);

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
        aria-label={t('coaching.ariaLabel', language)}
        className={`shrink-0 z-20 w-full border-t px-4 pb-[env(safe-area-inset-bottom)] backdrop-blur ${chrome.surfaceBar}`}
      >
        <div className="min-h-[64px] flex items-center justify-between">
          <div className="min-w-0">
            <p className={`text-sm font-semibold ${chrome.textPrimary}`}>
              {t('coaching.emptyHeading', language)}
            </p>
            <p className={`truncate text-xs ${chrome.textSecondary}`}>
              {t('coaching.emptyBody', language)}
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
  const differentialBadgeText = recommendation.differential_meta
    ? formatDifferentialBadge(recommendation.differential_meta, language)
    : recommendation.differential_badge;

  const renderPeekHeaderButton = (expandedView: boolean) => (
    <button
      type="button"
      onClick={onToggleExpand}
      aria-expanded={expandedView}
      aria-label={
        expandedView
          ? t('coaching.collapseAria', language)
          : t('coaching.expandAria', language)
      }
      className={`flex h-16 w-full items-center gap-3 px-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${chrome.focusRing}`}
    >
      <span
        className="inline-flex min-w-[54px] items-center justify-center rounded-lg px-2 py-1 text-xl font-semibold tabular-nums text-slate-950"
        style={{ backgroundColor: activeColor }}
      >
        {activeWinPct}%
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`text-base font-semibold ${chrome.textPrimary}`}>
            {getLocalizedStrokeName(activeCandidate.stroke_code, language)}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-semibold ${chrome.surfaceSubtle}`}
          >
            {getZoneLabel(activeCandidate.landing_zone, language)}
          </span>
        </div>
        <p className={`truncate text-sm ${chrome.textSecondary}`}>
          {activeCue}
        </p>
      </div>

      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${chrome.surfaceSubtle}`}
      >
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
        aria-label={t('coaching.ariaLabel', language)}
        aria-hidden={isExpanded || undefined}
        className={`shrink-0 z-20 w-full border-t pb-[env(safe-area-inset-bottom)] shadow-2xl backdrop-blur ${chrome.surfaceBar}`}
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
              className={`h-1 w-10 rounded-full ${chrome.handlePill}`}
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="flex w-full items-center justify-center pt-2 pb-1"
          >
            <span className={`h-1 w-10 rounded-full ${chrome.handlePill}`} />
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
            className={`fixed inset-0 z-30 ${chrome.scrim}`}
          />
          <section
            role="region"
            aria-label={t('coaching.expandedAriaLabel', language)}
            className={`fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)] shadow-2xl backdrop-blur ${chrome.surfaceSheet}`}
          >
            <div
              data-testid="coaching-drag-handle"
              onPointerDown={handleDragPointerDown}
              onPointerUp={handleDragPointerUp}
              className="touch-none flex w-full cursor-grab items-center justify-center pt-2 pb-1"
            >
              <span
                aria-hidden="true"
                className={`h-1 w-10 rounded-full ${chrome.handlePill}`}
              />
            </div>

            {renderPeekHeaderButton(true)}

            <div
              data-testid="coaching-drawer-content"
              className={`max-h-[65dvh] overflow-y-auto border-t px-4 py-3 space-y-3 ${chrome.divider}`}
            >
              {/* Tactical & Engine Status Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="inference-latency-pill"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${getOfflinePillClass(
                    offlineState,
                    theme
                  )}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`}
                  />
                  <span>{getOfflineStatusLabel(offlineState, language)}</span>
                  {hasLatency && <span>· {Math.round(latencyMs)} ms</span>}
                </span>
                {differentialBadgeText && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${chrome.goldBadge}`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {differentialBadgeText}
                  </span>
                )}
                {activeCandidate.has_margin_warning && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${chrome.warningBadge}`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('coaching.tightLineMargin', language)}
                  </span>
                )}
                {activeCandidate.is_defensive_recovery && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${chrome.recoveryBadge}`}
                  >
                    <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('coaching.recoverToTPoint', language)}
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
                      className={`w-full rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                        isSelected
                          ? chrome.surfaceCardActive
                          : `${chrome.surfaceCard} ${chrome.surfaceCardHover}`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-semibold ${chrome.textMuted}`}
                          >
                            #{candidate.rank}
                          </span>
                          <span
                            className={`text-sm font-semibold ${chrome.textPrimary}`}
                          >
                            {getLocalizedStrokeName(
                              candidate.stroke_code,
                              language
                            )}
                          </span>
                          <span className={`text-xs ${chrome.textMuted}`}>
                            {getZoneLabel(candidate.landing_zone, language)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums text-xs font-semibold">
                          <span className={chrome.textMuted}>
                            {t('coaching.proPick', language, { pct: shotPct })}
                          </span>
                          <span
                            className="rounded px-2 py-0.5 text-slate-950"
                            style={{ backgroundColor: badgeColor }}
                          >
                            {t('coaching.winPct', language, { pct: winPct })}
                          </span>
                        </div>
                      </div>
                      <p className={`mt-1 text-sm ${chrome.textSecondary}`}>
                        {cue}
                      </p>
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
