import { useState } from 'react';
import { Minus, Plus, RefreshCw, RotateCcw, Volume2, X } from 'lucide-react';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import {
  OFFLINE_STATUS_META,
  type OfflineStatusState,
} from '../hooks/useOfflineStatus';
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

  const statusMeta = OFFLINE_STATUS_META[offlineState];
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
      aria-label="Tactical Settings"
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
              Settings
            </h2>
            <span
              data-testid="engine-status-pill"
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getOfflinePillClass(offlineState, theme)}`}
            >
              {statusMeta.label}
            </span>
            {hasLatency && (
              <span
                data-testid="settings-latency-pill"
                className={`rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums ${neutralPillClass}`}
              >
                {Math.round(latencyMs)} ms
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close Settings"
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
            <span>New app update cached</span>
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
              Refresh
            </button>
          </div>
        )}

        {/* Score Steppers (0-30) */}
        <div
          data-testid="score-steppers-grid"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div className={`rounded-xl border p-3 ${chrome.surfaceCard}`}>
            <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
              Acting Score
            </span>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                aria-label="Decrease Acting Score"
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
                aria-label="Increase Acting Score"
                onClick={() => onSetActingScore(clampScore(actingScore + 1))}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={`rounded-xl border p-3 ${chrome.surfaceCard}`}>
            <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
              Opponent Score
            </span>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                aria-label="Decrease Opponent Score"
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
                aria-label="Increase Opponent Score"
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

        {/* Ball Round & Serve Start Toggle */}
        <div className={`rounded-xl border p-3 space-y-3 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-sm font-semibold ${chrome.textPrimary}`}>
              Ball Round
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease Ball Round"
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
                aria-label="Increase Ball Round"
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
            Serve Start (Round 1)
          </button>
        </div>

        {/* Accessible Incoming Stroke Selector (D-07) */}
        <div className="space-y-1.5">
          <label
            htmlFor="incoming-stroke-select"
            className={`block text-xs font-semibold ${chrome.textMuted}`}
          >
            Incoming Stroke (Accessible Selector)
          </label>
          <select
            id="incoming-stroke-select"
            aria-label="Incoming Stroke"
            value={incomingCode}
            onChange={(e) => onSelectStroke(Number(e.target.value))}
            className={`w-full min-h-[48px] rounded-xl border px-3 text-base capitalize focus:outline-none focus-visible:ring-2 ${chrome.surfaceInput} ${chrome.focusRing}`}
          >
            {STROKE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Language Selector */}
        <div className="space-y-1.5">
          <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
            Coaching Language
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

        {/* Court Theme Selector */}
        <div className="space-y-1.5">
          <span className={`block text-xs font-semibold ${chrome.textMuted}`}>
            Court Theme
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
              Tournament Green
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
              High-Contrast Dark
            </button>
          </div>
        </div>

        {/* Independent Incoming Shuttle Toggle */}
        <button
          type="button"
          aria-pressed={independentShuttle}
          onClick={() => onSetIndependentShuttle(!independentShuttle)}
          className={`w-full min-h-[48px] rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
            independentShuttle ? chrome.accentSoft : chrome.surfaceControl
          }`}
        >
          Incoming Shuttle Drag: {independentShuttle ? 'Independent' : 'Synced'}
        </button>

        {/* Voice Coaching (TTS) */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              Voice Coaching (TTS)
            </span>
            <span
              data-testid="voice-status-pill"
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                voiceStatus === 'ready' ? readyBadgeClass : chrome.warningBadge
              }`}
            >
              {voiceStatus === 'ready'
                ? 'Voice Ready'
                : 'Voice Unavailable — Visual Cues Active'}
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
              <span>Voice Cues: {voiceEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => onTestVoice?.()}
              className={`min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              Test Voice
            </button>
          </div>
        </div>

        {/* Tier-2 Anonymous Telemetry (Opt-In) */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              Anonymous Telemetry (Opt-In)
            </span>
            {remoteModelVersion && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${readyBadgeClass}`}
              >
                Tier-2 v{remoteModelVersion}
              </span>
            )}
          </div>
          <p className={`text-[11px] leading-relaxed ${chrome.textMuted}`}>
            Zero PII or device IDs. Batches (&lt;= 50 rally events) flush
            silently on page hide only when enabled.
          </p>
          <button
            type="button"
            aria-pressed={telemetryOptIn}
            onClick={() => onSetTelemetryOptIn?.(!telemetryOptIn)}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
              telemetryOptIn ? chrome.accentSoft : chrome.surfaceControl
            }`}
          >
            Telemetry Sharing: {telemetryOptIn ? 'ON (Anonymous)' : 'OFF'}
          </button>
        </div>

        {/* Live Camera & Calibration (v2) */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              Live Camera &amp; Calibration (v2)
            </span>
            <span
              data-testid="calibration-status-badge"
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                isCalibrated ? readyBadgeClass : neutralPillClass
              }`}
            >
              {isCalibrated ? 'Calibrated' : 'Not Calibrated'}
            </span>
          </div>
          <p className={`text-[11px] leading-relaxed ${chrome.textMuted}`}>
            Tap 4 clockwise singles corners to compute an offline 3×3 DLT
            homography matrix.
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => onOpenCalibration?.()}
              className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
            >
              Calibrate Court (4-Point)
            </button>
            <button
              type="button"
              onClick={() => onOpenLiveCamera?.()}
              className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.accentSoft} ${chrome.focusRing}`}
            >
              Launch Live Camera (v2)
            </button>
          </div>
        </div>

        {/* Personalized Drills (v2) */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              Personalized Drills (v2)
            </span>
            {weaknessCount > 0 && (
              <span
                data-testid="settings-weakness-count-badge"
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${chrome.goldBadge}`}
              >
                {weaknessCount} logged
              </span>
            )}
          </div>
          <p className={`text-[11px] leading-relaxed ${chrome.textMuted}`}>
            Generate a 2–4 week progressive multi-shuttle plan from your logged
            tactical gaps.
          </p>
          <button
            type="button"
            onClick={() => onOpenDrillPlan?.()}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
          >
            Personalized Drills
          </button>
        </div>

        {/* Video Analysis (v2 Preview) */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              Video Analysis (v2 Preview)
            </span>
            <span className={`text-[11px] ${chrome.textMuted}`}>
              MP4 / MOV (H.264), &lt;= 50 MB
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenVideoAnalysis?.()}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
          >
            Upload &amp; Analyze Clip (v2)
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
            Reset Rally
          </button>

          {!confirmResetSettings ? (
            <button
              type="button"
              onClick={() => setConfirmResetSettings(true)}
              className={`w-full min-h-[48px] rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.dangerSoft} ${chrome.focusRing}`}
            >
              Reset Settings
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
                Restore default English language, Neutral persona, and
                Tournament Green theme?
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
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetSettings(false)}
                  className={`min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
