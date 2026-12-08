import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Film,
  Loader2,
  Play,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import type { VideoTimelineEvent } from '../api/tier2Client';
import type { MediaDockState } from '../hooks/useMediaDockController';
import {
  LOCAL_VIDEO_COPY,
  useVideoAnalysis,
} from '../hooks/useVideoAnalysis';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { CourtTheme, Language } from '../types/tactical';
import { getChromeTokens } from '../utils/themeTokens';

export interface VideoAnalysisDockProps {
  dockState: MediaDockState;
  onMinimize: () => void;
  onExpand: () => void;
  onClose: () => void;
  onLoadTimelineEvent: (event: VideoTimelineEvent) => void;
  pollIntervalMs?: number;
  theme?: CourtTheme;
  language?: Language;
}

export function VideoAnalysisDock({
  dockState,
  onMinimize,
  onExpand,
  onClose,
  onLoadTimelineEvent,
  pollIntervalMs = 500,
  theme = 'green',
  language = 'en',
}: VideoAnalysisDockProps) {
  const chrome = getChromeTokens(theme);
  const isMinimized = dockState === 'minimized';
  const copy = LOCAL_VIDEO_COPY[language] ?? LOCAL_VIDEO_COPY.en;
  const sampleButtonLabel = t('video.trySample', language);

  const analysis = useVideoAnalysis({
    onLoadTimelineEvent,
    onAutoCollapse: onMinimize,
    pollIntervalMs,
    language,
  });

  const handleClose = () => {
    analysis.cancelAndReset();
    onClose();
  };

  if (isMinimized) {
    const stepperText =
      analysis.activeEvent && analysis.activeIndex !== null
        ? `${t('dock.shotProgress', language, {
            current: analysis.activeIndex + 1,
            total: analysis.timeline.length,
          })} · ${getLocalizedStrokeName(
            analysis.activeEvent.incoming_core_type_code,
            language
          )}`
        : t('video.title', language);

    return (
      <section
        role="region"
        data-testid="video-rally-stepper"
        aria-label={t('video.dialogAria', language)}
        className={`w-full border-b shadow-md px-2 py-1 ${chrome.surfaceBar}`}
      >
        {analysis.isBusy ? (
          <div className="flex items-center gap-2 min-h-[48px]">
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span
              className={`min-w-0 flex-1 truncate text-xs font-semibold tabular-nums ${chrome.textPrimary}`}
            >
              {analysis.statusMessage ?? t('video.analyzing', language)} (
              {analysis.progressPct}%)
            </span>
            <button
              type="button"
              data-testid="dock-expand"
              aria-label={t('dock.expandAria', language)}
              onClick={onExpand}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="dock-close"
              aria-label={t('dock.closeAria', language)}
              onClick={handleClose}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 min-h-[48px]">
            <button
              type="button"
              data-testid="stepper-prev"
              disabled={!analysis.canStepPrev}
              aria-label={t('dock.prevShotAria', language)}
              onClick={analysis.stepPrev}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 disabled:opacity-40 disabled:cursor-not-allowed ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <span
              data-testid="stepper-label"
              className={`flex-1 min-w-0 truncate text-center text-xs font-semibold tabular-nums ${chrome.textPrimary}`}
            >
              {stepperText}
            </span>
            <button
              type="button"
              data-testid="stepper-next"
              disabled={!analysis.canStepNext}
              aria-label={t('dock.nextShotAria', language)}
              onClick={analysis.stepNext}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 disabled:opacity-40 disabled:cursor-not-allowed ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="dock-expand"
              aria-label={t('dock.expandAria', language)}
              onClick={onExpand}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="dock-close"
              aria-label={t('dock.closeAria', language)}
              onClick={handleClose}
              className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      role="region"
      data-testid="video-analysis-dock"
      aria-label={t('video.dialogAria', language)}
      className={`w-full border-b shadow-md max-h-[45dvh] overflow-y-auto px-3 py-2 space-y-2 ${chrome.surfaceBar}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Film
              className={`h-4 w-4 shrink-0 ${chrome.textSecondary}`}
              aria-hidden="true"
            />
            <h2
              className={`truncate text-base font-semibold leading-tight ${chrome.textPrimary}`}
            >
              {t('video.title', language)}
            </h2>
            {analysis.isSampleMode && (
              <span
                className={`rounded-lg border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${chrome.goldBadge}`}
              >
                {t('video.sampleModeBadge', language)}
              </span>
            )}
          </div>
          <p className={`text-sm ${chrome.textSecondary}`}>
            {t('video.uploadDesc', language)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {(analysis.isBusy || analysis.timeline.length > 0) && (
            <button
              type="button"
              data-testid="dock-minimize"
              aria-label={t('dock.minimizeAria', language)}
              onClick={onMinimize}
              className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <ChevronUp className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            data-testid="dock-close"
            aria-label={t('dock.closeAria', language)}
            onClick={handleClose}
            className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Non-blocking Offline Notice */}
      {analysis.isOffline && (
        <div
          data-testid="video-offline-notice"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${chrome.warningBadge}`}
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.offlineNotice(sampleButtonLabel)}</span>
        </div>
      )}

      {/* Upload Card */}
      <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
        <label
          htmlFor="video-clip-input"
          className={`block text-xs font-semibold ${chrome.textSecondary}`}
        >
          {t('video.uploadHeading', language)}
        </label>
        <input
          id="video-clip-input"
          aria-label={t('video.chooseVideo', language)}
          type="file"
          accept="video/mp4,video/quicktime,.mp4,.mov"
          disabled={analysis.isBusy}
          onChange={(e) => analysis.selectFile(e.target.files?.[0] ?? null)}
          className={`block w-full text-xs ${chrome.textSecondary} file:mr-3 file:min-h-[40px] file:rounded-lg file:border file:px-3 file:text-xs file:font-semibold`}
        />
        {analysis.selectedFile && (
          <div className={`text-xs ${chrome.textMuted}`}>
            {copy.selectedPrefix}:{' '}
            <span className={`font-semibold ${chrome.textPrimary}`}>
              {analysis.selectedFile.name}
            </span>{' '}
            ({(analysis.selectedFile.size / 1_048_576).toFixed(2)} MB)
          </div>
        )}

        <div className="space-y-2">
          <span
            className={`block text-xs font-semibold ${chrome.textSecondary}`}
          >
            {t('video.cameraAngleLabel', language)}
          </span>
          <div
            data-testid="video-camera-angle-toggle"
            role="group"
            aria-label={t('video.cameraAngleLabel', language)}
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              data-testid="camera-angle-court-level"
              aria-pressed={analysis.cameraAngle === 'court_level'}
              disabled={analysis.isBusy}
              onClick={() => analysis.setCameraAngle('court_level')}
              className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${chrome.focusRing} ${
                analysis.cameraAngle === 'court_level'
                  ? `border-transparent ${chrome.accentSolid}`
                  : chrome.surfaceControl
              }`}
            >
              {t('video.angleCourtLevel', language)}
            </button>
            <button
              type="button"
              data-testid="camera-angle-high-angle"
              aria-pressed={analysis.cameraAngle === 'high_angle'}
              disabled={analysis.isBusy}
              onClick={() => analysis.setCameraAngle('high_angle')}
              className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${chrome.focusRing} ${
                analysis.cameraAngle === 'high_angle'
                  ? `border-transparent ${chrome.accentSolid}`
                  : chrome.surfaceControl
              }`}
            >
              {t('video.angleHighAngle', language)}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={
              !analysis.selectedFile || analysis.isBusy || analysis.isOffline
            }
            onClick={() => void analysis.uploadAndAnalyze()}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${chrome.accentSolid} ${chrome.focusRing}`}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t('settings.analyzeMatchVideo', language)}</span>
          </button>

          <button
            type="button"
            data-testid="video-try-sample-btn"
            disabled={analysis.isBusy}
            onClick={analysis.loadSampleTimeline}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 disabled:opacity-50 ${chrome.surfaceControl} ${chrome.focusRing}`}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{sampleButtonLabel}</span>
          </button>
        </div>
      </div>

      {/* Validation / Error Alert */}
      {analysis.errorMessage && (
        <div
          role="alert"
          data-testid="video-error-alert"
          className={`rounded-xl border px-3 py-2 text-sm ${chrome.dangerSoft}`}
        >
          {analysis.errorMessage}
        </div>
      )}

      {/* Progress Bar */}
      {(analysis.isBusy || analysis.phase === 'completed') && (
        <div className="space-y-1">
          <div
            className={`flex items-center justify-between text-xs ${chrome.textSecondary}`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {analysis.isBusy ? (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
              <span className="truncate">
                {analysis.statusMessage ?? t('video.analyzing', language)}
              </span>
            </span>
            <span className="shrink-0 tabular-nums font-semibold">
              {analysis.progressPct}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={analysis.progressPct}
            className={`h-2 w-full overflow-hidden rounded-full ${chrome.surfaceSubtle}`}
          >
            <div
              className="h-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${analysis.progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Detected Rally Timeline */}
      {analysis.timeline.length > 0 && (
        <div className={`space-y-2 border-t pt-2 ${chrome.divider}`}>
          <h3
            className={`text-xs font-semibold uppercase tracking-wide ${chrome.textMuted}`}
          >
            {t('video.timelineHeading', language)} (
            {t('video.shotCount', language, {
              count: analysis.timeline.length,
            })}
            )
          </h3>
          <ul className="space-y-1.5">
            {analysis.timeline.map((ev, idx) => {
              const isActive = idx === analysis.activeIndex;
              return (
                <li
                  key={ev.event_id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                    isActive ? chrome.surfaceCardActive : chrome.surfaceCard
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className={`truncate text-sm font-semibold ${chrome.textPrimary}`}
                    >
                      #{idx + 1}{' '}
                      {getLocalizedStrokeName(
                        ev.incoming_core_type_code,
                        language
                      )}
                    </div>
                    <div
                      className={`text-xs tabular-nums ${chrome.textMuted}`}
                    >
                      {copy.shotMeta(
                        ev.timestamp_s.toFixed(1),
                        ev.ball_round,
                        Math.round(ev.confidence * 100)
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => analysis.selectShot(idx)}
                    className={`min-h-[48px] shrink-0 rounded-xl px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${
                      isActive ? chrome.accentSolid : chrome.surfaceControl
                    } ${chrome.focusRing}`}
                  >
                    {t('video.applyToCourt', language)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
