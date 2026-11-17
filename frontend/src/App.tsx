import { useRef } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';
import { CourtCanvas } from './components/CourtCanvas';
import { RadialStrokeWheel } from './components/RadialStrokeWheel';
import { STROKE_OPTIONS } from './config/policyConfig';
import { useCourtPointers } from './hooks/useCourtPointers';
import { useTacticalBoard } from './hooks/useTacticalBoard';

export default function App() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const board = useTacticalBoard();

  const pointerHandlers = useCourtPointers({
    svgRef,
    onMovePlayer: board.setPlayerPosition,
    onMoveOpponent: board.setOpponentPosition,
    onMoveShuttle: board.setShuttlePosition,
  });

  const activeStrokeLabel =
    STROKE_OPTIONS.find(
      (opt) => opt.code === board.query.incoming_core_type_code
    )?.label ?? 'clear';

  return (
    <main
      className={`h-[100dvh] w-full overflow-hidden relative select-none flex items-center justify-center ${
        board.theme === 'dark' ? 'bg-[#020617]' : 'bg-[#14532D]'
      }`}
    >
      <div className="w-full h-full flex items-center justify-center">
        <CourtCanvas
          svgRef={svgRef}
          theme={board.theme}
          query={board.query}
          independentShuttle={board.independentShuttle}
          pointerHandlers={pointerHandlers}
          onOpenStrokeWheel={() => board.setIsWheelOpen(true)}
        />
      </div>

      {/* Floating Change Shot / Reset Rally compact action cluster */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => board.setIsWheelOpen(true)}
          className="pointer-events-auto flex min-h-[48px] min-w-[48px] items-center gap-2 rounded-full border border-[#FACC15]/60 bg-slate-900/95 px-4 py-2 text-sm font-semibold text-[#FACC15] shadow-lg backdrop-blur transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
          <span className="capitalize">Change Shot ({activeStrokeLabel})</span>
        </button>

        <button
          type="button"
          onClick={board.resetRally}
          aria-label="Reset Rally"
          className="pointer-events-auto flex min-h-[48px] min-w-[48px] items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/95 px-4 py-2 text-sm font-semibold text-slate-100 shadow-lg backdrop-blur transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Reset Rally</span>
        </button>
      </div>

      <RadialStrokeWheel
        isOpen={board.isWheelOpen}
        selectedCode={board.query.incoming_core_type_code}
        onSelect={board.selectStroke}
        onClose={() => board.setIsWheelOpen(false)}
      />
    </main>
  );
}
