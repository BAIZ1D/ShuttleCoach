import { useEffect, useMemo, useRef } from 'react';
import { Camera, Play, Square, VideoOff, Volume2, X } from 'lucide-react';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import {
  useLivePerception,
  type CameraStatus,
  type LiveRadarUpdate,
  type PerceptionMode,
} from '../hooks/useLivePerception';
import { loadStoredHomography } from '../perception/homography';
import type { Language } from '../types/tactical';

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
  language?: Language;
}

const STATUS_BADGE_STYLE: Record<CameraStatus, string> = {
  idle: 'border-slate-700 bg-slate-800 text-slate-300',
  requesting: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  active: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  demo: 'border-[#FACC15]/50 bg-[#FACC15]/15 text-[#FACC15]',
  denied: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  unavailable: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
};

const LOCAL_CAMERA_COPY: Record<
  Language,
  {
    statusLabels: Record<CameraStatus, string>;
    hitsLabel: string;
    uncalibratedNotice: string;
    liveMatchLabel: string;
    drillModeLabel: string;
    demoPreviewText: string;
    idlePreviewText: string;
    cameraAccessHeading: string;
    runDemoLabel: string;
  }
> = {
  en: {
    statusLabels: {
      idle: 'Camera Paused',
      requesting: 'Starting…',
      active: 'Tracking Live',
      demo: 'Demo',
      denied: 'Camera Off',
      unavailable: 'Unavailable',
    },
    hitsLabel: 'Hits',
    uncalibratedNotice: 'Court lines not set yet — using default court view',
    liveMatchLabel: 'Live Match (2 Players)',
    drillModeLabel: 'Drill Mode (1 Player)',
    demoPreviewText: 'Practice Demo active — updating live court radar',
    idlePreviewText: 'Camera paused — start live camera or run Practice Demo',
    cameraAccessHeading: 'Camera Access Off',
    runDemoLabel: 'Run Practice Demo',
  },
  id: {
    statusLabels: {
      idle: 'Kamera Dijeda',
      requesting: 'Memulai…',
      active: 'Melacak Langsung',
      demo: 'Demo',
      denied: 'Kamera Mati',
      unavailable: 'Tidak Tersedia',
    },
    hitsLabel: 'Pukulan',
    uncalibratedNotice: 'Garis lapangan belum diatur — memakai tampilan bawaan',
    liveMatchLabel: 'Pertandingan Langsung (2 Pemain)',
    drillModeLabel: 'Mode Latihan (1 Pemain)',
    demoPreviewText: 'Demo Latihan aktif — memperbarui radar lapangan langsung',
    idlePreviewText: 'Kamera dijeda — mulai kamera langsung atau jalankan Demo Latihan',
    cameraAccessHeading: 'Akses Kamera Mati',
    runDemoLabel: 'Jalankan Demo Latihan',
  },
  ms: {
    statusLabels: {
      idle: 'Kamera Dijeda',
      requesting: 'Memulakan…',
      active: 'Menjejak Langsung',
      demo: 'Demo',
      denied: 'Kamera Mati',
      unavailable: 'Tidak Tersedia',
    },
    hitsLabel: 'Pukulan',
    uncalibratedNotice: 'Garisan gelanggang belum ditetapkan — guna paparan lalai',
    liveMatchLabel: 'Perlawanan Langsung (2 Pemain)',
    drillModeLabel: 'Mod Latihan (1 Pemain)',
    demoPreviewText: 'Demo Latihan aktif — mengemas kini radar gelanggang langsung',
    idlePreviewText: 'Kamera dijeda — mula kamera langsung atau jalankan Demo Latihan',
    cameraAccessHeading: 'Akses Kamera Dimatikan',
    runDemoLabel: 'Jalankan Demo Latihan',
  },
  th: {
    statusLabels: {
      idle: 'หยุดกล้องชั่วคราว',
      requesting: 'กำลังเริ่ม…',
      active: 'กำลังติดตามสด',
      demo: 'เดโม',
      denied: 'ปิดกล้องอยู่',
      unavailable: 'ไม่พร้อมใช้งาน',
    },
    hitsLabel: 'ลูกตี',
    uncalibratedNotice: 'ยังไม่ได้ตั้งค่าเส้นสนาม — ใช้มุมมองสนามมาตรฐาน',
    liveMatchLabel: 'แข่งจริง (2 คน)',
    drillModeLabel: 'โหมดฝึกซ้อม (1 คน)',
    demoPreviewText: 'กำลังเล่นโหมดจำลองแรลลี่ — อัปเดตเรดาร์สนามสด',
    idlePreviewText: 'หยุดกล้องอยู่ — เริ่มกล้องสดหรือเปิดโหมดจำลองแรลลี่',
    cameraAccessHeading: 'ปิดสิทธิ์กล้องอยู่',
    runDemoLabel: 'เปิดโหมดจำลองแรลลี่',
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
  language = 'en',
}: LiveCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const storedHomography = useMemo(
    () => (isOpen ? loadStoredHomography()?.matrix ?? null : null),
    [isOpen]
  );

  const {
    mode,
    cameraStatus,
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

  const copy = LOCAL_CAMERA_COPY[language] ?? LOCAL_CAMERA_COPY.en;
  const badgeClassName = STATUS_BADGE_STYLE[cameraStatus];
  const badgeLabel = copy.statusLabels[cameraStatus];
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
      aria-label={t('camera.dialogAria', language)}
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
              {t('camera.title', language)}
            </h2>
            <div
              data-testid="live-radar-status-pill"
              className={`inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badgeClassName}`}
            >
              <span>{badgeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {copy.hitsLabel}: {hitCount}
              </span>
              {lastDetectedStroke && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {getLocalizedStrokeName(lastDetectedStroke.code, language)}
                  </span>
                </>
              )}
              {fps > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t('camera.fpsLabel', language, { fps })}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label={t('camera.closeAria', language)}
            onClick={handleClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Uncalibrated Court Notice */}
        {!storedHomography && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <span>{copy.uncalibratedNotice}</span>
            {onOpenCalibration && (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenCalibration();
                }}
                className="min-h-[36px] rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 font-semibold text-amber-200 hover:bg-amber-400/25"
              >
                {t('settings.courtLineSetup', language)}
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
            {copy.liveMatchLabel}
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
            {copy.drillModeLabel}
          </button>
        </div>

        {/* Drill Mode Manual Feed Stroke Selector */}
        {mode === 'drill' && (
          <div className="space-y-1.5">
            <label
              htmlFor="drill-feed-stroke-select"
              className="block text-xs font-semibold text-slate-300"
            >
              {t('camera.drillFeedStroke', language)}
            </label>
            <select
              id="drill-feed-stroke-select"
              aria-label={t('camera.drillFeedStroke', language)}
              value={drillFeedStroke}
              onChange={(e) => setDrillFeedStroke(Number(e.target.value))}
              className="w-full min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-base text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              {STROKE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {getLocalizedStrokeName(opt.code, language)}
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
                  ? copy.demoPreviewText
                  : copy.idlePreviewText}
              </p>
            </div>
          )}
        </div>

        {/* Graceful Fallback Banner */}
        {showFallbackBanner && (
          <div
            data-testid="camera-fallback-banner"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-2"
          >
            <div className="font-semibold">{copy.cameraAccessHeading}</div>
            <p className="text-rose-200/90">
              {t('camera.permissionDenied', language)}
            </p>
            <button
              type="button"
              onClick={() => void startCamera(videoRef.current)}
              className="min-h-[36px] rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
            >
              {t('camera.tryAgain', language)}
            </button>
          </div>
        )}

        {/* Live Telemetry Readout */}
        {(playerPos || opponentPos) && (
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
              <span className="block text-slate-400">
                {t('puck.me', language)} (m)
              </span>
              <span className="font-semibold tabular-nums">
                {playerPos
                  ? `${playerPos.xM.toFixed(2)}, ${playerPos.yM.toFixed(2)}`
                  : '—'}
              </span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
              <span className="block text-slate-400">
                {t('puck.opp', language)} (m)
              </span>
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
            <span>
              {voiceEnabled
                ? t('settings.voiceCuesOn', language)
                : t('settings.voiceCuesOff', language)}
            </span>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {voiceStatus === 'ready'
                ? t('settings.voiceReady', language)
                : t('settings.voiceUnavailable', language)}
            </span>
            <button
              type="button"
              onClick={() => onTestVoice?.()}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              {t('settings.testVoice', language)}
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
              <span>{t('camera.startCamera', language)}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stop}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white transition hover:bg-rose-400"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>{t('camera.stopCamera', language)}</span>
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
            <span>{copy.runDemoLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
