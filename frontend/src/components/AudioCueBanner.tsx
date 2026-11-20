export interface AudioCueState {
  id: number;
  text: string;
  usedFallback: boolean;
}

export interface AudioCueBannerProps {
  cue: AudioCueState | null;
}

export function AudioCueBanner({ cue }: AudioCueBannerProps) {
  if (!cue) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="audio-cue-banner"
      className="pointer-events-none fixed top-safe-toast left-1/2 z-[70] -translate-x-1/2 flex max-w-safe-toast items-center gap-2 rounded-2xl border-2 border-[#FACC15] bg-slate-950/95 px-4 py-2 text-sm font-normal text-[#FACC15] shadow-2xl backdrop-blur"
    >
      <span className="shrink-0 rounded-full bg-[#FACC15]/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
        {cue.usedFallback ? 'Visual Cue' : 'Voice Cue'}
      </span>
      <span className="min-w-0 line-clamp-2 font-semibold">{cue.text}</span>
    </div>
  );
}
