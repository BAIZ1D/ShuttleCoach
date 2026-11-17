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
      className="pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-full border-2 border-[#FACC15] bg-slate-950/95 px-4 py-2 text-sm font-bold text-[#FACC15] shadow-2xl backdrop-blur"
    >
      <span className="rounded-full bg-[#FACC15]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FACC15]">
        {cue.usedFallback ? 'Visual Cue' : 'Voice Cue'}
      </span>
      <span className="whitespace-nowrap">{cue.text}</span>
    </div>
  );
}
