import { useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { STROKE_OPTIONS } from '../config/policyConfig';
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
        {/* Header + Demo Engine Status Pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-white">Settings</h2>
            <span
              data-testid="engine-status-pill"
              className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300"
            >
              Demo Engine
            </span>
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
