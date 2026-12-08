import { useState } from 'react';
import { Minus, Plus, RefreshCw, RotateCcw, Volume2, X } from 'lucide-react';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import type { MediaDockMode } from '../hooks/useMediaDockController';
import type { OfflineStatusState } from '../hooks/useOfflineStatus';
import {
  getLocalizedStrokeName,
  getOfflineStatusLabel,
  t,
} from '../i18n/translations';
import type { CourtTheme, Language } from '../types/tactical';
import { getChromeTokens, getOfflinePillClass } from '../utils/themeTokens';

export interface SettingsDrawerProps {
  isOpen: boolean;
  actingScore: number;
  opponentScore: number;
  ballRound: number;
  incomingCode: number;
  language: Language;
  theme: CourtTheme;
  independentShuttle: boolean;
  offlineState?: OfflineStatusState;
  latencyMs?: number | null;
  updateAvailable?: boolean;
  telemetryOptIn?: boolean;
  remoteModelVersion?: string | null;
  isCalibrated?: boolean;
  activeDockMode?: MediaDockMode;
  voiceEnabled?: boolean;
  voiceStatus?: VoiceStatus;
  weaknessCount?: number;
  onApplyUpdate?: () => void;
  onSetTelemetryOptIn?: (enabled: boolean) => void;
  onToggleVoice?: (enabled: boolean) => void;
  onTestVoice?: () => void;
  onOpenCalibration?: () => void;
  onOpenLiveCamera?: () => void;
  onOpenVideoAnalysis?: () => void;
  onOpenDrillPlan?: () => void;
  onClose: () => void;
  onSetActingScore: (score: number) => void;
  onSetOpponentScore: (score: number) => void;
  onSetBallRound: (round: number) => void;
  onSelectStroke: (code: number) => void;
  onSetLanguage: (lang: Language) => void;
  onSetTheme: (theme: CourtTheme) => void;
  onSetIndependentShuttle: (enabled: boolean) => void;
  onResetRally: () => void;
  onResetSettings: () => void;
}

const LANGUAGES: ReadonlyArray<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'id', label: 'ID' },
  { code: 'ms', label: 'MS' },
  { code: 'th', label: 'TH' },
];

function clampScore(value: number): number {
  return Math.min(Math.max(value, 0), 30);
}

export function SettingsDrawer({
  isOpen,
  actingScore,
  opponentScore,
  ballRound,
  incomingCode,
  language,
  theme,
  independentShuttle,
  offlineState = 'preview',
  latencyMs = null,
  updateAvailable = false,
  telemetryOptIn = false,
  remoteModelVersion = null,
  isCalibrated = false,
  activeDockMode = 'none',
  voiceEnabled = false,
  voiceStatus = 'fallback-visual',
  weaknessCount = 0,
  onApplyUpdate,
  onSetTelemetryOptIn,
  onToggleVoice,
  onTestVoice,
  onOpenCalibration,
  onOpenLiveCamera,
  onOpenVideoAnalysis,
  onOpenDrillPlan,
  onClose,
  onSetActingScore,
  onSetOpponentScore,
  onSetBallRound,
  onSelectStroke,
  onSetLanguage,
  onSetTheme,
  onSetIndependentShuttle,
  onResetRally,
  onResetSettings,
}: SettingsDrawerProps) {
  const [confirmResetSettings, setConfirmResetSettings] = useState(false);

  if (!isOpen) {
    return null;
  }

  const hasLatency = latencyMs !== null && Number.isFinite(latencyMs);
  const chrome = getChromeTokens(theme);
  const isDark = theme === 'dark';
  const readyBadgeClass = isDark
    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
    : 'border-emerald-600/35 bg-emerald-50 text-emerald-800';
  const neutralPillClass = isDark
    ? 'border-slate-700 bg-slate-800 text-slate-200'
    : 'border-stone-300 bg-stone-100 text-slate-800';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('settings.dialogAria', language)}
      className={`fixed inset-0 z-50 flex justify-end ${chrome.scrim} backdrop-blur-sm`}
      onClick={onClose}
    >
      <div
        data-testid="settings-drawer-panel"
        className={`h-full w-full max-w-sm overflow-y-auto border-l p-5 shadow-2xl space-y-5 ${chrome.surfaceSheet}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + 4-State Engine Status & Latency Pills */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`text-lg font-semibold ${chrome.textPrimary}`}>
              {t('settings.title', language)}
            </h2>
            <span
              data-testid="engine-status-pill"
              className={`rounded border px-2 py-0.5 text-xs font-semibold ${getOfflinePillClass(offlineState, theme)}`}
            >
              {getOfflineStatusLabel(offlineState, language)}
            </span>
            {hasLatency && (
              <span
                data-testid="settings-latency-pill"
                className={`rounded border px-2 py-0.5 text-xs font-semibold tabular-nums ${neutralPillClass}`}
              >
                {Math.round(latencyMs)} ms
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label={t('settings.closeAria', language)}
            onClick={onClose}
            className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full transition focus:outline-none focus-visible:ring-2 ${chrome.textSecondary} ${chrome.surfaceCardHover} ${chrome.focusRing}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {updateAvailable && (
          <div
            data-testid="sw-update-banner"
            className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs ${chrome.updateBanner}`}
          >
            <span>{t('settings.updateCached', language)}</span>
            <button
              type="button"
              onClick={onApplyUpdate}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                isDark
                  ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                  : 'bg-sky-700 text-white hover:bg-sky-600'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('settings.refresh', language)}
            </button>
          </div>
        )}

        {/* Prominent Top Language Selector */}
        <div data-testid="language-selector-section" className="space-y-1.5">
          <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
            {t('settings.coachingLanguage', language)}
          </span>
          <div className="grid grid-cols-4 gap-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                aria-pressed={language === lang.code}
                onClick={() => onSetLanguage(lang.code)}
                className={`min-h-[48px] rounded-lg border text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                  language === lang.code
                    ? `border-transparent ${chrome.accentSolid}`
                    : chrome.surfaceControl
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Score Steppers (0-30) */}
        <div
          data-testid="score-steppers-grid"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div className={`rounded-xl border p-3 ${chrome.surfaceCard}`}>
            <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
              {t('settings.myScore', language)}
            </span>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                aria-label={t('settings.decreaseMyScore', language)}
                onClick={() => onSetActingScore(clampScore(actingScore - 1))}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                className={`text-xl font-semibold tabular-nums ${chrome.textPrimary}`}
              >
                {actingScore}
              </span>
              <button
                type="button"
                aria-label={t('settings.increaseMyScore', language)}
                onClick={() => onSetActingScore(clampScore(actingScore + 1))}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={`rounded-xl border p-3 ${chrome.surfaceCard}`}>
            <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
              {t('settings.opponentScore', language)}
            </span>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                aria-label={t('settings.decreaseOpponentScore', language)}
                onClick={() =>
                  onSetOpponentScore(clampScore(opponentScore - 1))
                }
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                className={`text-xl font-semibold tabular-nums ${chrome.textPrimary}`}
              >
                {opponentScore}
              </span>
              <button
                type="button"
                aria-label={t('settings.increaseOpponentScore', language)}
                onClick={() =>
                  onSetOpponentScore(clampScore(opponentScore + 1))
                }
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Rally Shot Counter & Serve Start Toggle */}
        <div className={`rounded-xl border p-3 space-y-3 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-sm font-semibold ${chrome.textPrimary}`}>
              {t('settings.rallyShot', language)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t('settings.decreaseRallyShot', language)}
                onClick={() => onSetBallRound(Math.max(1, ballRound - 1))}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                className={`min-w-[2ch] text-center text-lg font-semibold tabular-nums ${chrome.textPrimary}`}
              >
                {ballRound}
              </span>
              <button
                type="button"
                aria-label={t('settings.increaseRallyShot', language)}
                onClick={() => onSetBallRound(ballRound + 1)}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            aria-pressed={ballRound === 1}
            onClick={() => onSetBallRound(ballRound === 1 ? 3 : 1)}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
              ballRound === 1 ? chrome.goldSoft : chrome.surfaceControl
            }`}
          >
            {t('settings.serveStartBtn', language)}
          </button>
        </div>

        {/* Accessible Incoming Shot Selector */}
        <div className="space-y-1.5">
          <label
            htmlFor="incoming-stroke-select"
            className={`block text-xs font-semibold ${chrome.textMuted}`}
          >
            {t('settings.incomingShotLabel', language)}
          </label>
          <select
            id="incoming-stroke-select"
            aria-label={t('settings.incomingShotLabel', language)}
            value={incomingCode}
            onChange={(e) => onSelectStroke(Number(e.target.value))}
            className={`w-full min-h-[48px] rounded-xl border px-3 text-base focus:outline-none focus-visible:ring-2 ${chrome.surfaceInput} ${chrome.focusRing}`}
          >
            {STROKE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {getLocalizedStrokeName(opt.code, language)}
              </option>
            ))}
          </select>
        </div>

        {/* Court Theme Selector */}
        <div className="space-y-1.5">
          <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
            {t('settings.courtTheme', language)}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={theme === 'green'}
              onClick={() => onSetTheme('green')}
              className={`min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                theme === 'green'
                  ? 'border-transparent bg-[#0D6E5B] text-white ring-2 ring-emerald-500'
                  : chrome.surfaceControl
              }`}
            >
              {t('settings.themeGreen', language)}
            </button>
            <button
              type="button"
              aria-pressed={theme === 'dark'}
              onClick={() => onSetTheme('dark')}
              className={`min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                theme === 'dark'
                  ? 'border-transparent bg-[#0A3D36] text-white ring-2 ring-emerald-400'
                  : chrome.surfaceControl
              }`}
            >
              {t('settings.themeDark', language)}
            </button>
          </div>
        </div>

        {/* Independent Shuttle Marker Toggle */}
        <button
          type="button"
          aria-pressed={independentShuttle}
          onClick={() => onSetIndependentShuttle(!independentShuttle)}
          className={`w-full min-h-[48px] rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
            independentShuttle ? chrome.accentSoft : chrome.surfaceControl
          }`}
        >
          {t('settings.shuttleDragLabel', language)}:{' '}
          {independentShuttle
            ? t('settings.shuttleIndependent', language)
            : t('settings.shuttleSynced', language)}
        </button>

        {/* Voice Coaching */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              {t('settings.voiceCoaching', language)}
            </span>
            <span
              data-testid="voice-status-pill"
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                voiceStatus === 'ready'
                  ? isDark
                    ? 'text-emerald-300'
                    : 'text-emerald-800'
                  : isDark
                    ? 'text-amber-300'
                    : 'text-amber-800'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  voiceStatus === 'ready'
                    ? isDark
                      ? 'bg-emerald-400'
                      : 'bg-emerald-600'
                    : isDark
                      ? 'bg-amber-400'
                      : 'bg-amber-600'
                }`}
              />
              {voiceStatus === 'ready'
                ? t('settings.voiceReady', language)
                : t('settings.voiceUnavailable', language)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={voiceEnabled}
              onClick={() => onToggleVoice?.(!voiceEnabled)}
              className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                voiceEnabled ? chrome.accentSoft : chrome.surfaceControl
              }`}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {voiceEnabled
                  ? t('settings.voiceCuesOn', language)
                  : t('settings.voiceCuesOff', language)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onTestVoice?.()}
              className={`min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              {t('settings.testVoice', language)}
            </button>
          </div>
        </div>

        {/* Online Sync & Anonymous Practice Stats */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              {t('settings.onlineSync', language)}
            </span>
            {remoteModelVersion && (
              <span
                className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${readyBadgeClass}`}
              >
                {t('settings.syncVersion', language, {
                  version: remoteModelVersion,
                })}
              </span>
            )}
          </div>
          <p className={`text-[11px] leading-relaxed ${chrome.textMuted}`}>
            {t('settings.privacyNote', language)}
          </p>
          <button
            type="button"
            aria-pressed={telemetryOptIn}
            onClick={() => onSetTelemetryOptIn?.(!telemetryOptIn)}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
              telemetryOptIn ? chrome.accentSoft : chrome.surfaceControl
            }`}
          >
            {telemetryOptIn
              ? t('settings.sharePracticeStatsOn', language)
              : t('settings.sharePracticeStatsOff', language)}
          </button>
        </div>

        {/* Live Camera Coach & Court Line Setup */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              {t('settings.liveCameraCoach', language)}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {activeDockMode === 'camera' && (
                <span
                  data-testid="camera-dock-active-badge"
                  className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${readyBadgeClass}`}
                >
                  {t('dock.activeBadge', language)}
                </span>
              )}
              <span
                data-testid="calibration-status-badge"
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                  isCalibrated
                    ? isDark
                      ? 'text-emerald-300'
                      : 'text-emerald-800'
                    : chrome.textMuted
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    isCalibrated
                      ? isDark
                        ? 'bg-emerald-400'
                        : 'bg-emerald-600'
                      : isDark
                        ? 'bg-slate-500'
                        : 'bg-slate-400'
                  }`}
                />
                {isCalibrated
                  ? t('settings.courtSetupReady', language)
                  : t('settings.courtSetupNeeded', language)}
              </span>
            </div>
          </div>
          <p className={`text-[11px] leading-relaxed ${chrome.textMuted}`}>
            {t('settings.courtSetupDesc', language)}
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => onOpenCalibration?.()}
              className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
            >
              {t('settings.courtLineSetup', language)}
            </button>
            <button
              type="button"
              onClick={() => onOpenLiveCamera?.()}
              className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.accentSoft} ${chrome.focusRing}`}
            >
              {t('settings.startLiveCamera', language)}
            </button>
          </div>
        </div>

        {/* Practice Drills */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              {t('settings.practiceDrills', language)}
            </span>
            {weaknessCount > 0 && (
              <span
                data-testid="settings-weakness-count-badge"
                className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${chrome.goldBadge}`}
              >
                {t('settings.loggedCount', language, { count: weaknessCount })}
              </span>
            )}
          </div>
          <p className={`text-[11px] leading-relaxed ${chrome.textMuted}`}>
            {t('settings.practiceDrillsDesc', language)}
          </p>
          <button
            type="button"
            onClick={() => onOpenDrillPlan?.()}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
          >
            {t('settings.openPracticeDrills', language)}
          </button>
        </div>

        {/* Match Video Analysis */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              {t('settings.matchVideoAnalysis', language)}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {activeDockMode === 'video' && (
                <span
                  data-testid="video-dock-active-badge"
                  className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${readyBadgeClass}`}
                >
                  {t('dock.activeBadge', language)}
                </span>
              )}
              <span className={`text-[11px] ${chrome.textMuted}`}>
                {t('settings.videoFormatLimit', language)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenVideoAnalysis?.()}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
          >
            {t('settings.analyzeMatchVideo', language)}
          </button>
        </div>

        {/* Actions: Reset Rally + Inline Two-Tap Reset Settings */}
        <div className={`space-y-2 border-t pt-4 ${chrome.divider}`}>
          <button
            type="button"
            onClick={onResetRally}
            className={`flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {t('settings.resetRally', language)}
          </button>

          {!confirmResetSettings ? (
            <button
              type="button"
              onClick={() => setConfirmResetSettings(true)}
              className={`w-full min-h-[48px] rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.dangerSoft} ${chrome.focusRing}`}
            >
              {t('settings.resetSettings', language)}
            </button>
          ) : (
            <div
              className={`rounded-xl border p-3 space-y-2 ${
                isDark
                  ? 'border-red-500/50 bg-red-500/10'
                  : 'border-red-600/40 bg-red-50'
              }`}
            >
              <p className={`text-xs ${chrome.textPrimary}`}>
                {t('settings.resetConfirmBody', language)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSettings();
                    setConfirmResetSettings(false);
                  }}
                  className={`min-h-[48px] rounded-lg bg-red-600 px-3 text-xs font-semibold text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 ${chrome.focusRing}`}
                >
                  {t('settings.confirmReset', language)}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetSettings(false)}
                  className={`min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
                >
                  {t('settings.keepSettings', language)}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
