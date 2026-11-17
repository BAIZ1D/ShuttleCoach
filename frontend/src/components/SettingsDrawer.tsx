import { useState } from 'react';
import { Minus, Plus, RefreshCw, RotateCcw, Volume2, X } from 'lucide-react';
import {
  requestVideoUploadSession,
  type VideoUploadSessionResponse,
} from '../api/tier2Client';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import {
  OFFLINE_STATUS_META,
  type OfflineStatusState,
} from '../hooks/useOfflineStatus';
import type { CourtTheme, Language } from '../types/tactical';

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
  const [videoStagingBusy, setVideoStagingBusy] = useState(false);
  const [videoSession, setVideoSession] =
    useState<VideoUploadSessionResponse | null>(null);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const handleTestVideoStaging = async () => {
    setVideoStagingBusy(true);
    setVideoNotice(null);
    const result = await requestVideoUploadSession({
      filename: 'rally-sample.mp4',
      content_type: 'video/mp4',
      file_size_bytes: 12_582_912,
      chunk_size_bytes: 1_048_576,
    });
    setVideoStagingBusy(false);
    if (result) {
      setVideoSession(result);
    } else {
      setVideoSession(null);
      setVideoNotice(
        'Offline or Tier-2 API unconfigured — core coaching remains 100% available.'
      );
    }
  };

  const statusMeta = OFFLINE_STATUS_META[offlineState];
  const hasLatency = latencyMs !== null && Number.isFinite(latencyMs);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tactical Settings"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-sm overflow-y-auto border-l border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + 4-State Engine Status & Latency Pills */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-white">Settings</h2>
            <span
              data-testid="engine-status-pill"
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.pillClass}`}
            >
              {statusMeta.label}
            </span>
            {hasLatency && (
              <span
                data-testid="settings-latency-pill"
                className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-200"
              >
                {Math.round(latencyMs)} ms
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={onClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {updateAvailable && (
          <div
            data-testid="sw-update-banner"
            className="flex items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-200"
          >
            <span>New app update cached</span>
            <button
              type="button"
              onClick={onApplyUpdate}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-sky-500 px-2.5 font-semibold text-slate-950 hover:bg-sky-400"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          </div>
        )}

        {/* Score Steppers (0-30) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs font-semibold text-slate-400">
              Acting Score
            </span>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                aria-label="Decrease Acting Score"
                onClick={() => onSetActingScore(clampScore(actingScore - 1))}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-2xl font-semibold tabular-nums">
                {actingScore}
              </span>
              <button
                type="button"
                aria-label="Increase Acting Score"
                onClick={() => onSetActingScore(clampScore(actingScore + 1))}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs font-semibold text-slate-400">
              Opponent Score
            </span>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                aria-label="Decrease Opponent Score"
                onClick={() =>
                  onSetOpponentScore(clampScore(opponentScore - 1))
                }
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-2xl font-semibold tabular-nums">
                {opponentScore}
              </span>
              <button
                type="button"
                aria-label="Increase Opponent Score"
                onClick={() =>
                  onSetOpponentScore(clampScore(opponentScore + 1))
                }
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Ball Round & Serve Start Toggle */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-200">
              Ball Round
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease Ball Round"
                onClick={() => onSetBallRound(Math.max(1, ballRound - 1))}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[2ch] text-center text-lg font-semibold tabular-nums">
                {ballRound}
              </span>
              <button
                type="button"
                aria-label="Increase Ball Round"
                onClick={() => onSetBallRound(ballRound + 1)}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            aria-pressed={ballRound === 1}
            onClick={() => onSetBallRound(ballRound === 1 ? 3 : 1)}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-sm font-semibold transition ${
              ballRound === 1
                ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            Serve Start (Round 1)
          </button>
        </div>

        {/* Accessible Incoming Stroke Selector (D-07) */}
        <div className="space-y-1.5">
          <label
            htmlFor="incoming-stroke-select"
            className="block text-xs font-semibold text-slate-400"
          >
            Incoming Stroke (Accessible Selector)
          </label>
          <select
            id="incoming-stroke-select"
            aria-label="Incoming Stroke"
            value={incomingCode}
            onChange={(e) => onSelectStroke(Number(e.target.value))}
            className="w-full min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm capitalize text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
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
          <span className="block text-xs font-semibold text-slate-400">
            Coaching Language
          </span>
          <div className="grid grid-cols-4 gap-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                aria-pressed={language === lang.code}
                onClick={() => onSetLanguage(lang.code)}
                className={`min-h-[48px] rounded-lg text-xs font-semibold transition ${
                  language === lang.code
                    ? 'bg-[#FACC15] text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Court Theme Selector */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-400">
            Court Theme
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={theme === 'green'}
              onClick={() => onSetTheme('green')}
              className={`min-h-[48px] rounded-lg px-3 text-xs font-semibold transition ${
                theme === 'green'
                  ? 'bg-[#1B6B3A] text-white ring-2 ring-[#FACC15]'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              Tournament Green
            </button>
            <button
              type="button"
              aria-pressed={theme === 'dark'}
              onClick={() => onSetTheme('dark')}
              className={`min-h-[48px] rounded-lg px-3 text-xs font-semibold transition ${
                theme === 'dark'
                  ? 'bg-slate-950 text-white ring-2 ring-[#38BDF8]'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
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
          className={`w-full min-h-[48px] rounded-xl border px-4 text-sm font-semibold transition ${
            independentShuttle
              ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
              : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          Incoming Shuttle Drag: {independentShuttle ? 'Independent' : 'Synced'}
        </button>

        {/* Voice Coaching (TTS) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">
              Voice Coaching (TTS)
            </span>
            <span
              data-testid="voice-status-pill"
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                voiceStatus === 'ready'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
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
              className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                voiceEnabled
                  ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                  : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Voice Cues: {voiceEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => onTestVoice?.()}
              className="min-h-[48px] rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Test Voice
            </button>
          </div>
        </div>

        {/* Tier-2 Anonymous Telemetry (Opt-In) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">
              Anonymous Telemetry (Opt-In)
            </span>
            {remoteModelVersion && (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                Tier-2 v{remoteModelVersion}
              </span>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Zero PII or device IDs. Batches (&lt;= 50 rally events) flush
            silently on page hide only when enabled.
          </p>
          <button
            type="button"
            aria-pressed={telemetryOptIn}
            onClick={() => onSetTelemetryOptIn?.(!telemetryOptIn)}
            className={`w-full min-h-[48px] rounded-lg border px-3 text-xs font-semibold transition ${
              telemetryOptIn
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            Telemetry Sharing: {telemetryOptIn ? 'ON (Anonymous)' : 'OFF'}
          </button>
        </div>

        {/* Live Camera & Calibration (v2) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">
              Live Camera &amp; Calibration (v2)
            </span>
            <span
              data-testid="calibration-status-badge"
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                isCalibrated
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {isCalibrated ? 'Calibrated' : 'Not Calibrated'}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Tap 4 clockwise singles corners to compute an offline 3×3 DLT
            homography matrix.
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => onOpenCalibration?.()}
              className="w-full min-h-[48px] rounded-lg border border-[#FACC15]/50 bg-[#FACC15]/10 px-3 text-xs font-semibold text-[#FACC15] transition hover:bg-[#FACC15]/20"
            >
              Calibrate Court (4-Point)
            </button>
            <button
              type="button"
              onClick={() => onOpenLiveCamera?.()}
              className="w-full min-h-[48px] rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              Launch Live Camera (v2)
            </button>
          </div>
        </div>

        {/* Personalized Drills (v2) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">
              Personalized Drills (v2)
            </span>
            {weaknessCount > 0 && (
              <span
                data-testid="settings-weakness-count-badge"
                className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300"
              >
                {weaknessCount} logged
              </span>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Generate a 2–4 week progressive multi-shuttle plan from your logged
            tactical gaps.
          </p>
          <button
            type="button"
            onClick={() => onOpenDrillPlan?.()}
            className="w-full min-h-[48px] rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/20"
          >
            Personalized Drills
          </button>
        </div>

        {/* Video Analysis (v2 Preview) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">
              Video Analysis (v2 Preview)
            </span>
            <span className="text-[11px] text-slate-400">
              MP4 / MOV (H.264), &lt;= 50 MB
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenVideoAnalysis?.()}
            className="w-full min-h-[48px] rounded-lg border border-[#FACC15]/50 bg-[#FACC15]/10 px-3 text-xs font-semibold text-[#FACC15] transition hover:bg-[#FACC15]/20"
          >
            Upload &amp; Analyze Clip (v2)
          </button>
          <button
            type="button"
            disabled={videoStagingBusy}
            onClick={handleTestVideoStaging}
            className="w-full min-h-[48px] rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:opacity-60"
          >
            {videoStagingBusy
              ? 'Staging Handshake…'
              : 'Test v2 Staging Handshake'}
          </button>
          {videoSession && (
            <div
              data-testid="video-staging-result"
              className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 text-[11px] text-slate-300 space-y-1.5"
            >
              <div className="font-semibold text-sky-300">
                Staged Session: {videoSession.session_id}
              </div>
              <div className="text-slate-400">
                Chunks: {videoSession.chunk_count} | Codecs:{' '}
                {videoSession.supported_codecs.join(', ')}
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-400">
                {videoSession.pipeline_roadmap.map((stage) => (
                  <li key={stage.stage}>
                    <span className="text-slate-200">{stage.component}:</span>{' '}
                    {stage.description}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {videoNotice && (
            <p
              data-testid="video-staging-notice"
              className="text-[11px] text-slate-400"
            >
              {videoNotice}
            </p>
          )}
        </div>

        {/* Actions: Reset Rally + Inline Two-Tap Reset Settings */}
        <div className="space-y-2 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onResetRally}
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Rally
          </button>

          {!confirmResetSettings ? (
            <button
              type="button"
              onClick={() => setConfirmResetSettings(true)}
              className="w-full min-h-[48px] rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 px-4 text-sm font-semibold text-[#EF4444] hover:bg-[#EF4444]/20"
            >
              Reset Settings
            </button>
          ) : (
            <div className="rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-3 space-y-2">
              <p className="text-xs text-slate-200">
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
                  className="min-h-[48px] rounded-lg bg-[#EF4444] px-3 text-xs font-semibold text-white hover:bg-red-600"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetSettings(false)}
                  className="min-h-[48px] rounded-lg bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700"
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
