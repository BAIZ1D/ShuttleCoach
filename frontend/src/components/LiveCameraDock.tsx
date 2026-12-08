import { useEffect, useRef } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Play,
  Square,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import {
  useLivePerception,
  type CameraStatus,
  type LiveRadarUpdate,
} from '../hooks/useLivePerception';
import type {
  CameraLaunchRequest,
  MediaDockState,
} from '../hooks/useMediaDockController';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { HomographyMatrix } from '../perception/homography';
import type { CourtTheme, Language } from '../types/tactical';
import { getChromeTokens } from '../utils/themeTokens';

export interface LiveCameraDockProps {
  dockState: MediaDockState;
  homography: HomographyMatrix | null;
  launchRequest?: CameraLaunchRequest;
  onMinimize: () => void;
  onExpand: () => void;
  onClose: () => void;
  onRadarUpdate: (update: LiveRadarUpdate) => void;
  onOpenCalibration?: () => void;
  voiceEnabled?: boolean;
  voiceStatus?: VoiceStatus;
  onToggleVoice?: (enabled: boolean) => void;
  onTestVoice?: () => void;
  theme?: CourtTheme;
  language?: Language;
}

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
    idlePreviewText:
      'Kamera dijeda — mulai kamera langsung atau jalankan Demo Latihan',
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
    uncalibratedNotice:
      'Garisan gelanggang belum ditetapkan — guna paparan lalai',
    liveMatchLabel: 'Perlawanan Langsung (2 Pemain)',
    drillModeLabel: 'Mod Latihan (1 Pemain)',
    demoPreviewText:
      'Demo Latihan aktif — mengemas kini radar gelanggang langsung',
    idlePreviewText:
      'Kamera dijeda — mula kamera langsung atau jalankan Demo Latihan',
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

function getStatusTone(
  status: CameraStatus,
  isDark: boolean
): { dotClass: string; textClass: string } {
  switch (status) {
    case 'active':
    case 'demo':
      return {
        dotClass: isDark ? 'bg-emerald-400' : 'bg-emerald-600',
        textClass: isDark ? 'text-emerald-300' : 'text-emerald-800',
      };
    case 'requesting':
      return {
        dotClass: isDark ? 'bg-sky-400' : 'bg-sky-600',
        textClass: isDark ? 'text-sky-300' : 'text-sky-800',
      };
    case 'denied':
      return {
        dotClass: isDark ? 'bg-red-400' : 'bg-red-600',
        textClass: isDark ? 'text-red-300' : 'text-red-700',
      };
    case 'unavailable':
      return {
        dotClass: isDark ? 'bg-amber-400' : 'bg-amber-600',
        textClass: isDark ? 'text-amber-300' : 'text-amber-800',
      };
    case 'idle':
    default:
      return {
        dotClass: isDark ? 'bg-slate-500' : 'bg-slate-400',
        textClass: isDark ? 'text-slate-300' : 'text-slate-700',
      };
  }
}

export function LiveCameraDock({
  dockState,
  homography,
  launchRequest,
  onMinimize,
  onExpand,
  onClose,
  onRadarUpdate,
  onOpenCalibration,
  voiceEnabled = false,
  voiceStatus = 'fallback-visual',
  onToggleVoice,
  onTestVoice,
  theme = 'green',
  language = 'en',
}: LiveCameraDockProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chrome = getChromeTokens(theme);
  const isMinimized = dockState === 'minimized';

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
    homography,
    onRadarUpdate,
  });

  // Apply explicit Drill Mode / stroke launch request without auto-starting camera (D-11, D-14)
  const lastLaunchIdRef = useRef<number>(0);
  useEffect(() => {
    if (!launchRequest || launchRequest.id <= 0) {
      return;
    }
    if (launchRequest.id === lastLaunchIdRef.current) {
      return;
    }
    lastLaunchIdRef.current = launchRequest.id;
    if (launchRequest.mode !== undefined) {
      setMode(launchRequest.mode);
    }
    if (launchRequest.drillStroke !== undefined) {
      setDrillFeedStroke(launchRequest.drillStroke);
    }
  }, [
    launchRequest,
    launchRequest?.id,
    launchRequest?.mode,
    launchRequest?.drillStroke,
    setMode,
    setDrillFeedStroke,
  ]);

  // One-shot auto-minimize when camera or Practice Demo transitions into running (D-01)
  const onMinimizeRef = useRef(onMinimize);
  onMinimizeRef.current = onMinimize;
  const prevStatusRef = useRef<CameraStatus>(cameraStatus);
  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = cameraStatus;
    const wasRunning = prev === 'active' || prev === 'demo';
    const isNowRunning = cameraStatus === 'active' || cameraStatus === 'demo';
    if (!wasRunning && isNowRunning) {
      onMinimizeRef.current();
    }
  }, [cameraStatus]);

  const copy = LOCAL_CAMERA_COPY[language] ?? LOCAL_CAMERA_COPY.en;
  const statusTone = getStatusTone(cameraStatus, theme === 'dark');
  const badgeLabel = copy.statusLabels[cameraStatus];
  const isRunning =
    cameraStatus === 'active' ||
    cameraStatus === 'demo' ||
    cameraStatus === 'requesting';
  const showFallbackBanner =
    cameraStatus === 'denied' || cameraStatus === 'unavailable';

  const handleStopAndClose = () => {
    stop();
    onClose();
  };

  const handleCloseIdle = () => {
    stop();
    onClose();
  };

  const miniLine1 = `${
    cameraStatus === 'demo' ? t('dock.practiceDemo', language) : badgeLabel
  } · ${t('dock.hitsCount', language, { count: hitCount })}`;
  const miniLine2 =
    mode === 'drill'
      ? t('dock.drillFeedSummary', language, {
          stroke: getLocalizedStrokeName(drillFeedStroke, language),
        })
      : lastDetectedStroke
        ? getLocalizedStrokeName(lastDetectedStroke.code, language)
        : t('camera.title', language);

  return (
    <section
      role="region"
      data-testid={isMinimized ? 'media-dock-mini-player' : 'live-camera-dock'}
      aria-label={t('camera.dialogAria', language)}
      className={
        isMinimized
          ? `w-full border-b shadow-md px-2 py-1 ${chrome.surfaceBar}`
          : `w-full border-b shadow-md max-h-[42dvh] overflow-y-auto px-3 py-2 space-y-2 ${chrome.surfaceBar}`
      }
    >
      {/* Top container preserving invariant child index 1 for live-camera-video-wrapper (D-02) */}
      <div
        className={
          isMinimized ? 'flex items-center gap-2 min-h-[48px]' : 'space-y-2'
        }
      >
        {/* Slot 0: Expanded Header + Status Pill */}
        {!isMinimized && (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5">
                <Camera
                  className={`h-4 w-4 shrink-0 ${chrome.textSecondary}`}
                  aria-hidden="true"
                />
                <h2
                  className={`truncate text-base font-semibold leading-tight ${chrome.textPrimary}`}
                >
                  {t('camera.title', language)}
                </h2>
              </div>
              <div
                data-testid="live-radar-status-pill"
                className={`inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold ${statusTone.textClass}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${statusTone.dotClass}`}
                />
                <span>{badgeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {copy.hitsLabel}: {hitCount}
                </span>
                {lastDetectedStroke && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {getLocalizedStrokeName(
                        lastDetectedStroke.code,
                        language
                      )}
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

            {isRunning ? (
              <button
                type="button"
                data-testid="dock-minimize"
                aria-label={t('dock.minimizeAria', language)}
                onClick={onMinimize}
                className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <ChevronUp className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="dock-close"
                aria-label={t('dock.closeAria', language)}
                onClick={handleCloseIdle}
                className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Slot 1 (Invariant): Single persistent <video> preview wrapper */}
        <div
          data-testid="live-camera-video-wrapper"
          className={
            isMinimized
              ? 'relative h-11 w-[64px] shrink-0 overflow-hidden rounded-lg border border-slate-700/60 bg-slate-950 flex items-center justify-center'
              : 'relative w-full max-h-[152px] aspect-video shrink-0 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950 flex items-center justify-center'
          }
        >
          <video
            ref={videoRef}
            data-testid="live-camera-video"
            playsInline
            muted
            className={
              cameraStatus === 'active'
                ? 'h-full w-full object-cover opacity-100'
                : 'h-full w-full object-cover opacity-0'
            }
          />
          {cameraStatus !== 'active' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-950/75 px-3 text-center">
              {cameraStatus === 'demo' ? (
                <Play
                  className={
                    isMinimized
                      ? 'h-4 w-4 text-emerald-400'
                      : 'h-6 w-6 text-emerald-400'
                  }
                  aria-hidden="true"
                />
              ) : (
                <VideoOff
                  className={
                    isMinimized
                      ? 'h-4 w-4 text-slate-400'
                      : 'h-6 w-6 text-slate-400'
                  }
                  aria-hidden="true"
                />
              )}
              {!isMinimized && (
                <p className="text-xs text-slate-300">
                  {cameraStatus === 'demo'
                    ? copy.demoPreviewText
                    : copy.idlePreviewText}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Slot 2: Minimized 1-Row Summary & Controls */}
        {isMinimized && (
          <>
            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-xs font-semibold tabular-nums ${chrome.textPrimary}`}
              >
                {miniLine1}
              </p>
              <p className={`truncate text-xs ${chrome.textSecondary}`}>
                {miniLine2}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                data-testid="dock-expand"
                aria-label={t('dock.expandAria', language)}
                onClick={onExpand}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                <ChevronDown className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="dock-stop"
                aria-label={t('dock.stopAria', language)}
                onClick={handleStopAndClose}
                className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition focus:outline-none focus-visible:ring-2 ${chrome.dangerSoft} ${chrome.focusRing}`}
              >
                <Square className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Expanded Controls Below Video */}
      {!isMinimized && (
        <div className="space-y-2">
          {/* Uncalibrated Court Notice — hands off to calibration without stopping camera (D-10) */}
          {!homography && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${chrome.warningBadge}`}
            >
              <span>{copy.uncalibratedNotice}</span>
              {onOpenCalibration && (
                <button
                  type="button"
                  onClick={() => onOpenCalibration()}
                  className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.goldSoft} ${chrome.focusRing}`}
                >
                  {t('settings.courtLineSetup', language)}
                </button>
              )}
            </div>
          )}

          {/* Mode Segmented Toggle: Live Match vs Drill Mode (works live without stopping stream, D-04) */}
          <div
            className={`grid grid-cols-2 gap-1.5 rounded-xl border p-1 ${chrome.surfaceCard}`}
          >
            <button
              type="button"
              aria-pressed={mode === 'live'}
              onClick={() => setMode('live')}
              className={`min-h-[48px] rounded-lg border px-2.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                mode === 'live'
                  ? `border-transparent ${chrome.accentSolid}`
                  : chrome.surfaceControl
              }`}
            >
              {copy.liveMatchLabel}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'drill'}
              onClick={() => setMode('drill')}
              className={`min-h-[48px] rounded-lg border px-2.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                mode === 'drill'
                  ? `border-transparent ${chrome.accentSolid}`
                  : chrome.surfaceControl
              }`}
            >
              {copy.drillModeLabel}
            </button>
          </div>

          {/* Drill Mode Feed Stroke Selector (16px text-base mandatory per LAY-03) */}
          {mode === 'drill' && (
            <div className="space-y-1">
              <label
                htmlFor="drill-feed-stroke-select"
                className={`block text-xs font-semibold ${chrome.textSecondary}`}
              >
                {t('camera.drillFeedStroke', language)}
              </label>
              <select
                id="drill-feed-stroke-select"
                aria-label={t('camera.drillFeedStroke', language)}
                value={drillFeedStroke}
                onChange={(e) => setDrillFeedStroke(Number(e.target.value))}
                className={`w-full min-h-[48px] rounded-xl border px-3 text-base focus:outline-none focus-visible:ring-2 ${chrome.surfaceInput} ${chrome.focusRing}`}
              >
                {STROKE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {getLocalizedStrokeName(opt.code, language)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Graceful Camera Access Fallback Banner */}
          {showFallbackBanner && (
            <div
              role="alert"
              data-testid="camera-fallback-banner"
              className={`rounded-xl border p-3 text-sm space-y-2 ${chrome.dangerSoft}`}
            >
              <div className="text-xs font-semibold">
                {copy.cameraAccessHeading}
              </div>
              <p className="text-sm">{t('camera.permissionDenied', language)}</p>
              <button
                type="button"
                onClick={() => void startCamera(videoRef.current)}
                className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                {t('camera.tryAgain', language)}
              </button>
            </div>
          )}

          {/* Live Telemetry Readout */}
          {(playerPos || opponentPos) && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className={`rounded-lg border px-2.5 py-1.5 ${chrome.surfaceCard}`}>
                <span className={`block text-xs ${chrome.textMuted}`}>
                  {t('puck.me', language)} (m)
                </span>
                <span
                  className={`font-semibold tabular-nums ${chrome.textPrimary}`}
                >
                  {playerPos
                    ? `${playerPos.xM.toFixed(2)}, ${playerPos.yM.toFixed(2)}`
                    : '—'}
                </span>
              </div>
              <div className={`rounded-lg border px-2.5 py-1.5 ${chrome.surfaceCard}`}>
                <span className={`block text-xs ${chrome.textMuted}`}>
                  {t('puck.opp', language)} (m)
                </span>
                <span
                  className={`font-semibold tabular-nums ${chrome.textPrimary}`}
                >
                  {opponentPos
                    ? `${opponentPos.xM.toFixed(2)}, ${opponentPos.yM.toFixed(2)}`
                    : '—'}
                </span>
              </div>
            </div>
          )}

          {/* Compact Voice Coaching Row */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${chrome.surfaceCard}`}
          >
            <button
              type="button"
              aria-pressed={voiceEnabled}
              onClick={() => onToggleVoice?.(!voiceEnabled)}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.focusRing} ${
                voiceEnabled ? chrome.accentSoft : chrome.surfaceControl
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
              {voiceStatus !== 'ready' && (
                <span className={`text-xs ${chrome.textMuted}`}>
                  {t('settings.voiceUnavailable', language)}
                </span>
              )}
              <button
                type="button"
                onClick={() => onTestVoice?.()}
                className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
              >
                {t('settings.testVoice', language)}
              </button>
            </div>
          </div>

          {/* Primary Action Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {!isRunning ? (
              <button
                type="button"
                data-testid="live-camera-start-btn"
                onClick={() => void startCamera(videoRef.current)}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.accentSolid} ${chrome.focusRing}`}
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{t('camera.startCamera', language)}</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="dock-stop"
                onClick={handleStopAndClose}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.dangerSoft} ${chrome.focusRing}`}
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>{t('camera.stopCamera', language)}</span>
              </button>
            )}

            <button
              type="button"
              onClick={startDemo}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${chrome.surfaceControl} ${chrome.focusRing}`}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{copy.runDemoLabel}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
