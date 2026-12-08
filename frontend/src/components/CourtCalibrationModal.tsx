import { useMemo, useState, type MouseEvent } from 'react';
import { CheckCircle2, RotateCcw, Trash2, Undo2, X } from 'lucide-react';
import { t, type TranslationKey } from '../i18n/translations';
import {
  loadStoredHomography,
  resetHomography,
  saveHomography,
  solveHomographyDLT,
  validateCalibrationQuad,
  type HomographySolveResult,
  type Point2D,
} from '../perception/homography';
import type { Language } from '../types/tactical';

export interface CourtCalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCalibrated?: (calibrated: boolean) => void;
  language?: Language;
}

const FRAME_WIDTH = 640;
const FRAME_HEIGHT = 360;

const CORNER_GUIDE: ReadonlyArray<{
  index: number;
  cornerKey: TranslationKey;
  shortLabel: string;
  svgX: number;
  svgY: number;
}> = [
  {
    index: 0,
    cornerKey: 'calibration.cornerFarLeft',
    shortLabel: '1',
    svgX: 14,
    svgY: 12,
  },
  {
    index: 1,
    cornerKey: 'calibration.cornerFarRight',
    shortLabel: '2',
    svgX: 66,
    svgY: 12,
  },
  {
    index: 2,
    cornerKey: 'calibration.cornerNearRight',
    shortLabel: '3',
    svgX: 66,
    svgY: 108,
  },
  {
    index: 3,
    cornerKey: 'calibration.cornerNearLeft',
    shortLabel: '4',
    svgX: 14,
    svgY: 108,
  },
];

const LOCAL_COPY: Record<
  Language,
  {
    orderPrefix: string;
    undo: string;
    clear: string;
    savedNotice: string;
    clearedNotice: string;
    guideAria: string;
    frameAria: string;
  }
> = {
  en: {
    orderPrefix: 'Order',
    undo: 'Undo',
    clear: 'Clear',
    savedNotice: 'Court setup saved offline.',
    clearedNotice: 'Court setup cleared.',
    guideAria: 'Singles court clockwise corner guide',
    frameAria: 'Court corner selection frame',
  },
  id: {
    orderPrefix: 'Urutan',
    undo: 'Urungkan',
    clear: 'Hapus',
    savedNotice: 'Pengaturan lapangan disimpan offline.',
    clearedNotice: 'Pengaturan lapangan dihapus.',
    guideAria: 'Panduan urutan sudut lapangan tunggal',
    frameAria: 'Bingkai pilih sudut lapangan',
  },
  ms: {
    orderPrefix: 'Turutan',
    undo: 'Buat Asal',
    clear: 'Kosongkan',
    savedNotice: 'Tetapan gelanggang disimpan luar talian.',
    clearedNotice: 'Tetapan gelanggang dikosongkan.',
    guideAria: 'Panduan turutan penjuru gelanggang perseorangan',
    frameAria: 'Bingkai pilihan penjuru gelanggang',
  },
  th: {
    orderPrefix: 'ลำดับ',
    undo: 'ย้อนกลับ',
    clear: 'ล้าง',
    savedNotice: 'บันทึกเส้นสนามแบบออฟไลน์แล้ว',
    clearedNotice: 'ล้างการตั้งค่าเส้นสนามแล้ว',
    guideAria: 'แผนภาพลำดับมุมสนามเดี่ยว',
    frameAria: 'กรอบเลือกมุมสนาม',
  },
};

export function CourtCalibrationModal({
  isOpen,
  onClose,
  onCalibrated,
  language = 'en',
}: CourtCalibrationModalProps) {
  const [corners, setCorners] = useState<Point2D[]>(
    () => loadStoredHomography()?.corners ?? []
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const copy = LOCAL_COPY[language] ?? LOCAL_COPY.en;

  const evaluation = useMemo<{
    solved: HomographySolveResult | null;
    error: string | null;
  }>(() => {
    if (corners.length < 4) {
      return { solved: null, error: null };
    }
    const quad = validateCalibrationQuad(corners);
    if (!quad.valid) {
      return { solved: null, error: quad.reason };
    }
    try {
      const solved = solveHomographyDLT(corners);
      return { solved, error: null };
    } catch {
      return {
        solved: null,
        error: t('calibration.accuracyCheck', language),
      };
    }
  }, [corners, language]);

  if (!isOpen) {
    return null;
  }

  const nextIndex = corners.length;
  const nextGuide = nextIndex < 4 ? CORNER_GUIDE[nextIndex] : null;

  const handleCanvasClick = (event: MouseEvent<HTMLDivElement>) => {
    if (corners.length >= 4) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : FRAME_WIDTH;
    const height = rect.height > 0 ? rect.height : FRAME_HEIGHT;
    const x = Math.min(
      FRAME_WIDTH,
      Math.max(0, ((event.clientX - rect.left) / width) * FRAME_WIDTH)
    );
    const y = Math.min(
      FRAME_HEIGHT,
      Math.max(0, ((event.clientY - rect.top) / height) * FRAME_HEIGHT)
    );

    setSavedNotice(null);
    setCorners((prev) => [...prev, { x: Math.round(x), y: Math.round(y) }]);
  };

  const handleUndo = () => {
    setSavedNotice(null);
    setCorners((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setSavedNotice(null);
    setCorners([]);
  };

  const handleSave = () => {
    if (!evaluation.solved || corners.length !== 4) return;
    saveHomography(
      evaluation.solved.matrix,
      corners,
      evaluation.solved.maxReprojectionErrorM
    );
    setSavedNotice(copy.savedNotice);
    onCalibrated?.(true);
    onClose();
  };

  const handleReset = () => {
    resetHomography();
    setCorners([]);
    setSavedNotice(copy.clearedNotice);
    onCalibrated?.(false);
  };

  const polygonPoints = corners.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('calibration.dialogAria', language)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-y-auto max-h-[92dvh] rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-5 text-slate-100 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              {t('calibration.title', language)}
            </h2>
            <p className="text-xs text-slate-400">
              {t('calibration.subtitle', language)}
            </p>
          </div>
          <button
            type="button"
            data-testid="calibration-close-btn"
            aria-label={t('calibration.closeAria', language)}
            onClick={onClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-300 hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Live SVG Mini-Guide + Next Corner Prompt */}
        <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <svg
            viewBox="0 0 80 120"
            className="h-24 w-16 shrink-0 rounded-lg border border-slate-800 bg-[#14532D]"
            aria-label={copy.guideAria}
          >
            <rect
              x="14"
              y="12"
              width="52"
              height="96"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <line
              x1="14"
              y1="60"
              x2="66"
              y2="60"
              stroke="#FACC15"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
            {CORNER_GUIDE.map((corner) => {
              const isDone = corner.index < corners.length;
              const isNext = corner.index === nextIndex;
              return (
                <g key={corner.index}>
                  <circle
                    cx={corner.svgX}
                    cy={corner.svgY}
                    r={isNext ? 7 : 5}
                    fill={isDone ? '#22C55E' : isNext ? '#FACC15' : '#334155'}
                    stroke="#020617"
                    strokeWidth="1.2"
                  />
                  <text
                    x={corner.svgX}
                    y={corner.svgY + 2.5}
                    textAnchor="middle"
                    fontSize="7"
                    fontWeight="bold"
                    fill={isDone || isNext ? '#020617' : '#F8FAFC'}
                  >
                    {corner.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="space-y-1 text-xs">
            <div
              data-testid="next-corner-prompt"
              className="text-sm font-semibold text-[#FACC15]"
            >
              {nextGuide
                ? t('calibration.tapCornerPrompt', language, {
                    step: nextGuide.index + 1,
                    corner: t(nextGuide.cornerKey, language),
                  })
                : t('calibration.allCornersSet', language)}
            </div>
            <p className="text-slate-400">
              {copy.orderPrefix}: 1. {t('calibration.cornerFarLeft', language)} →
              2. {t('calibration.cornerFarRight', language)} → 3.{' '}
              {t('calibration.cornerNearRight', language)} → 4.{' '}
              {t('calibration.cornerNearLeft', language)}
            </p>
            {evaluation.solved && (
              <div className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {t('calibration.accuracyLabel', language, {
                    error: evaluation.solved.maxReprojectionErrorM.toFixed(4),
                  })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Clickable Court Corner Frame */}
        <div
          data-testid="calibration-canvas"
          role="button"
          tabIndex={0}
          aria-label={copy.frameAria}
          onClick={handleCanvasClick}
          onKeyDown={(e) => {
            if (e.key === 'Backspace') handleUndo();
          }}
          className="relative aspect-video w-full cursor-crosshair overflow-hidden rounded-xl border border-slate-700 bg-slate-950"
        >
          <svg
            viewBox={`0 0 ${FRAME_WIDTH} ${FRAME_HEIGHT}`}
            className="h-full w-full"
          >
            {/* Subtle perspective reference grid */}
            <polygon
              points="180,60 460,60 540,310 100,310"
              fill="#14532D"
              fillOpacity="0.25"
              stroke="#334155"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <line
              x1="145"
              y1="170"
              x2="495"
              y2="170"
              stroke="#475569"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {corners.length >= 2 && (
              <polygon
                points={polygonPoints}
                fill={evaluation.error ? '#EF4444' : '#FACC15'}
                fillOpacity="0.18"
                stroke={evaluation.error ? '#EF4444' : '#FACC15'}
                strokeWidth="2.5"
              />
            )}

            {corners.map((pt, idx) => (
              <g key={`${idx}-${pt.x}-${pt.y}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="10"
                  fill={evaluation.error ? '#EF4444' : '#FACC15'}
                  stroke="#020617"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={pt.y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="bold"
                  fill="#020617"
                >
                  {idx + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {evaluation.error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs font-normal text-red-300"
          >
            {evaluation.error}
          </div>
        )}

        {savedNotice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-normal text-emerald-300">
            {savedNotice}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div
            data-testid="calibration-footer-actions"
            className="flex flex-wrap items-center gap-2 w-full sm:w-auto"
          >
            <button
              type="button"
              onClick={handleUndo}
              disabled={corners.length === 0}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              {copy.undo}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={corners.length === 0}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {copy.clear}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t('calibration.resetCorners', language)}
            </button>
          </div>

          <button
            type="button"
            disabled={!evaluation.solved}
            onClick={handleSave}
            className="w-full sm:w-auto min-h-[48px] rounded-xl bg-[#FACC15] px-5 text-sm font-semibold text-slate-950 hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t('calibration.saveSetup', language)}
          </button>
        </div>
      </div>
    </div>
  );
}
