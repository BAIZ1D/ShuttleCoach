import { useMemo, useState } from 'react';
import { Dumbbell, Play, RotateCcw, Volume2, X } from 'lucide-react';
import { generateDrillPlan } from '../drills/drillGenerator';
import type { WeaknessProfile } from '../drills/weaknessProfiler';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { Language } from '../types/tactical';
import { getZoneLabel } from '../utils/zoneLabels';

export interface DrillPlanModalProps {
  isOpen: boolean;
  profile: WeaknessProfile;
  language: Language;
  onClose: () => void;
  onResetProfile: () => void;
  onStartDrillMode: (strokeCode: number, audioCallout: string) => void;
}

const WEEK_OPTIONS: ReadonlyArray<2 | 3 | 4> = [2, 3, 4];

export function DrillPlanModal({
  isOpen,
  profile,
  language,
  onClose,
  onResetProfile,
  onStartDrillMode,
}: DrillPlanModalProps) {
  const [weeks, setWeeks] = useState<2 | 3 | 4>(3);

  const plan = useMemo(
    () => generateDrillPlan(profile, { weeks, language }),
    [profile, weeks, language]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('drills.dialogAria', language)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-[#FACC15]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-white">
                {t('drills.title', language)}
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              {t('settings.practiceDrillsDesc', language)}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('drills.closeAria', language)}
            onClick={onClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Weakness Matrix Summary */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                {t('drills.weaknessProfile', language)}
              </span>
              <span
                data-testid="weakness-total-badge"
                className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300"
              >
                {t('settings.loggedCount', language, {
                  count: profile.totalLogged,
                })}
              </span>
            </div>
            <button
              type="button"
              onClick={onResetProfile}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('drills.resetProfile', language)}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {plan.hotspots.map((spot) => (
              <span
                key={`${spot.strokeCode}:${spot.zone}`}
                className="rounded-full border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200"
              >
                {getLocalizedStrokeName(spot.strokeCode, language)} ·{' '}
                {getZoneLabel(spot.zone, language)}
                {spot.count > 0
                  ? ` (${spot.count})`
                  : ` (${t('drills.defaultPlan', language)})`}
              </span>
            ))}
          </div>
        </div>

        {/* Week Duration Selector */}
        <div className="grid grid-cols-3 gap-2">
          {WEEK_OPTIONS.map((w) => {
            const active = weeks === w;
            return (
              <button
                key={w}
                type="button"
                aria-pressed={active}
                onClick={() => setWeeks(w)}
                className={`min-h-[48px] rounded-xl border text-xs font-semibold transition ${
                  active
                    ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {t('drills.weeksOption', language, { count: w })}
              </button>
            );
          })}
        </div>

        {/* Progressive Weekly Drill Cards */}
        <div className="space-y-3">
          {plan.weeks.map((weekPlan) => (
            <section
              key={weekPlan.week}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  {t('drills.weekHeading', language, { week: weekPlan.week })}
                </h3>
                <span className="text-xs font-medium text-emerald-300">
                  {weekPlan.focusTitle}
                </span>
              </div>

              <div className="space-y-2.5">
                {weekPlan.sessions.map((session) => (
                  <div
                    key={session.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-white">
                        {getLocalizedStrokeName(
                          session.targetStrokeCode,
                          language
                        )}{' '}
                        · {getZoneLabel(session.targetZone, language)}
                      </div>
                      <span className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-sky-300">
                        {t('drills.volumeSets', language, {
                          volume: session.shuttleVolume,
                          sets: session.sets,
                        })}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-300">
                      {session.recoveryCue}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('drills.voiceCue', language)}: &ldquo;
                        {session.audioCallout}&rdquo;
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          onStartDrillMode(
                            session.targetStrokeCode,
                            session.audioCallout
                          )
                        }
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 text-xs font-semibold text-slate-950 transition hover:bg-yellow-300"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('drills.startInDrillMode', language)}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
