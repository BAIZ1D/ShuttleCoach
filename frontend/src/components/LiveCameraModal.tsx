import { useEffect, useMemo, useRef } from 'react';
import { Camera, Play, Square, VideoOff, Volume2, X } from 'lucide-react';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import {
  useLivePerception,
  type CameraStatus,
  type LiveRadarUpdate,
  type PerceptionMode,
} from '../hooks/useLivePerception';
import { loadStoredHomography } from '../perception/homography';

export interface LiveCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRadarUpdate: (update: LiveRadarUpdate) => void;
  onOpenCalibration?: () => void;
  voiceEnabled?: boolean;
  voiceStatus?: VoiceStatus;
  onToggleVoice?: (enabled: boolean) => void;
  onTestVoice?: () => void;
  initialMode?: PerceptionMode;
  initialDrillStroke?: number;
}

const STATUS_BADGE: Record<
  CameraStatus,
  { label: string; className: string }
> = {
  idle: {
    label: 'Idle',
    className: 'border-slate-700 bg-slate-800 text-slate-300',
  },
  requesting: {
    label: 'Requesting',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  active: {
    label: 'Live',
    className: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  demo: {
    label: 'Demo',
    className: 'border-[#FACC15]/50 bg-[#FACC15]/15 text-[#FACC15]',
  },
  denied: {
    label: 'Denied',
    className: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
  unavailable: {
    label: 'Unavailable',
    className: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
};

export function LiveCameraModal({
  isOpen,
  onClose,
  onRadarUpdate,
  onOpenCalibration,
  voiceEnabled = false,
  voiceStatus = 'fallback-visual',
  onToggleVoice,
  onTestVoice,
  initialMode,
  initialDrillStroke,
}: LiveCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const storedHomography = useMemo(
    () => (isOpen ? loadStoredHomography()?.matrix ?? null : null),
    [isOpen]
  );

  const {
    mode,
    cameraStatus,
    errorMessage,
    playerPos,
    opponentPos,
    lastDetectedStroke,
    hitCount,
    fps,
    drillFeedStroke,
    setMode,
    setDrillFeedStroke,
    startCamera,
    startDemo,
    stop,
  } = useLivePerception({
    homography: storedHomography,
    onRadarUpdate,
  });

  useEffect(() => {
    if (!isOpen) {
      stop();
    } else {
      if (initialMode) {
        setMode(initialMode);
      }
      if (initialDrillStroke !== undefined) {
        setDrillFeedStroke(initialDrillStroke);
      }
    }
  }, [isOpen, initialMode, initialDrillStroke, setMode, setDrillFeedStroke, stop]);

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    stop();
    onClose();
  };

  const badge = STATUS_BADGE[cameraStatus];
  const isRunning =
    cameraStatus === 'active' ||
    cameraStatus === 'demo' ||
    cameraStatus === 'requesting';
  const showFallbackBanner =
    cameraStatus === 'denied' || cameraStatus === 'unavailable';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Camera Perception"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + 2D Radar Status Pill */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-white">
              Live Camera Perception
            </h2>
            <div
              data-testid="live-radar-status-pill"
              className={`inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}
            >
              <span>{badge.label}</span>
              <span aria-hidden="true">·</span>
              <span>Hits: {hitCount}</span>
              {lastDetectedStroke && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{lastDetectedStroke.label}</span>
                </>
              )}
              {fps > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{fps} fps</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Live Camera"
            onClick={handleClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Uncalibrated Court Notice */}
        {!storedHomography && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <span>Court not calibrated — using demo/uncalibrated fallback</span>
            {onOpenCalibration && (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenCalibration();
                }}
                className="min-h-[36px] rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 font-semibold text-amber-200 hover:bg-amber-400/25"
              >
                Calibrate Court
              </button>
            )}
          </div>
        )}

        {/* Mode Segmented Toggle: Live Match vs Drill Mode */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-1.5">
          <button
            type="button"
            aria-pressed={mode === 'live'}
            onClick={() => setMode('live')}
            className={`min-h-[48px] rounded-lg px-3 text-xs font-semibold transition ${
              mode === 'live'
                ? 'bg-[#FACC15] text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Live Match (2 Players)
          </button>
          <button
            type="button"
            aria-pressed={mode === 'drill'}
            onClick={() => setMode('drill')}
            className={`min-h-[48px] rounded-lg px-3 text-xs font-semibold transition ${
              mode === 'drill'
                ? 'bg-[#FACC15] text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Drill Mode (1 Player)
          </button>
        </div>

        {/* Drill Mode Manual Feed Stroke Selector */}
        {mode === 'drill' && (
          <div className="space-y-1.5">
            <label
              htmlFor="drill-feed-stroke-select"
              className="block text-xs font-semibold text-slate-300"
            >
              Drill Feed Stroke
            </label>
            <select
              id="drill-feed-stroke-select"
              aria-label="Drill Feed Stroke"
              value={drillFeedStroke}
              onChange={(e) => setDrillFeedStroke(Number(e.target.value))}
              className="w-full min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-base capitalize text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              {STROKE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Camera Video Preview */}
        <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          {cameraStatus !== 'active' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 px-4 text-center">
              <VideoOff className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="text-xs text-slate-300">
                {cameraStatus === 'demo'
                  ? 'Synthetic Rally Demo active — feeding live 2D radar updates'
                  : 'Camera preview idle — start camera or run Synthetic Rally Demo'}
              </p>
            </div>
          )}
        </div>

        {/* Graceful Fallback Banner */}
        {showFallbackBanner && (
          <div
            data-testid="camera-fallback-banner"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-1"
          >
            <div className="font-semibold">Camera Access Unavailable</div>
            <p className="text-rose-200/90">
              {errorMessage ??
                'Camera permission was denied or no camera was detected. Use Synthetic Rally Demo below to test live 2D radar.'}
            </p>
          </div>
        )}

        {/* Live Telemetry Readout */}
        {(playerPos || opponentPos) && (
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
              <span className="block text-slate-400">Player (m)</span>
              <span className="font-semibold tabular-nums">
                {playerPos
                  ? `${playerPos.xM.toFixed(2)}, ${playerPos.yM.toFixed(2)}`
                  : '—'}
              </span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
              <span className="block text-slate-400">Opponent (m)</span>
              <span className="font-semibold tabular-nums">
                {opponentPos
                  ? `${opponentPos.xM.toFixed(2)}, ${opponentPos.yM.toFixed(2)}`
                  : '—'}
              </span>
            </div>
          </div>
        )}

        {/* Compact Voice Coaching Row (iOS audio gesture unlock) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
          <button
            type="button"
            aria-pressed={voiceEnabled}
            onClick={() => onToggleVoice?.(!voiceEnabled)}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
              voiceEnabled
                ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voice Cues: {voiceEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {voiceStatus === 'ready' ? 'TTS Ready' : 'Visual Fallback'}
            </span>
            <button
              type="button"
              onClick={() => onTestVoice?.()}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Test Voice
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {!isRunning ? (
            <button
              type="button"
              onClick={() => void startCamera(videoRef.current)}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Start Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stop}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white transition hover:bg-rose-400"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>Stop</span>
            </button>
          )}

          <button
            type="button"
            onClick={startDemo}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              showFallbackBanner
                ? 'border-[#FACC15] bg-[#FACC15] text-slate-950 hover:bg-yellow-300'
                : 'border-[#FACC15]/50 bg-[#FACC15]/10 text-[#FACC15] hover:bg-[#FACC15]/20'
            }`}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Run Synthetic Rally Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
