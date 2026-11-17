import { Suspense, lazy, useRef, useState } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';
import { AudioCueBanner } from './components/AudioCueBanner';
import { CoachingPeekBar } from './components/CoachingPeekBar';
import { CourtCanvas } from './components/CourtCanvas';
import { CourtOverlay } from './components/CourtOverlay';
import { RadialStrokeWheel } from './components/RadialStrokeWheel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TopCornerControls } from './components/TopCornerControls';
import { STROKE_OPTIONS } from './config/policyConfig';
import { useCourtPointers } from './hooks/useCourtPointers';
import { useOfflineStatus } from './hooks/useOfflineStatus';
import { useTacticalBoard } from './hooks/useTacticalBoard';
import { loadStoredHomography } from './perception/homography';

const CourtCalibrationModal = lazy(() =>
  import('./components/CourtCalibrationModal').then((m) => ({
    default: m.CourtCalibrationModal,
  }))
);

const LiveCameraModal = lazy(() =>
  import('./components/LiveCameraModal').then((m) => ({
    default: m.LiveCameraModal,
  }))
);

const VideoAnalysisModal = lazy(() =>
  import('./components/VideoAnalysisModal').then((m) => ({
    default: m.VideoAnalysisModal,
  }))
);

const DrillPlanModal = lazy(() =>
  import('./components/DrillPlanModal').then((m) => ({
    default: m.DrillPlanModal,
  }))
);

export default function App() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const board = useTacticalBoard();
  const offline = useOfflineStatus(board.engineStatus);
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [isLiveCameraOpen, setIsLiveCameraOpen] = useState(false);
  const [isVideoAnalysisOpen, setIsVideoAnalysisOpen] = useState(false);
  const [isDrillPlanOpen, setIsDrillPlanOpen] = useState(false);
  const [liveCameraInitialMode, setLiveCameraInitialMode] = useState<
    'live' | 'drill'
  >('live');
  const [liveCameraInitialStroke, setLiveCameraInitialStroke] = useState<
    number | undefined
  >(undefined);
  const [isCalibrated, setIsCalibrated] = useState(
    () => loadStoredHomography() !== null
  );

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
      className={`h-[100dvh] w-full overflow-hidden relative select-none flex flex-col ${
        board.theme === 'dark' ? 'bg-[#020617]' : 'bg-[#14532D]'
      }`}
    >
      <TopCornerControls
        persona={board.query.persona}
        offlineState={offline.statusState}
        onSelectPersona={board.setPersona}
        onOpenSettings={() => board.setIsSettingsOpen(true)}
      />

      <AudioCueBanner cue={board.activeAudioCue} />

      <div className="flex-1 min-h-0 w-full pb-16 flex items-center justify-center">
        <CourtCanvas
          svgRef={svgRef}
          theme={board.theme}
          query={board.query}
          independentShuttle={board.independentShuttle}
          pointerHandlers={pointerHandlers}
          onOpenStrokeWheel={() => board.setIsWheelOpen(true)}
        >
          <CourtOverlay
            recommendation={board.recommendation}
            activeRank={board.activeRank}
            playerX={board.query.player_x_m}
            playerY={board.query.player_y_m}
            shuttleX={board.query.incoming_landing_x_m}
            shuttleY={board.query.incoming_landing_y_m}
            onSelectRank={board.setActiveRank}
          />
        </CourtCanvas>
      </div>

      {/* Floating Change Shot / Reset Rally compact action cluster above 64px peek bar */}
      <div className="pointer-events-none fixed bottom-20 right-3 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => board.setIsWheelOpen(true)}
          className="pointer-events-auto flex min-h-[48px] min-w-[48px] items-center gap-2 rounded-full border border-[#FACC15]/60 bg-slate-900/95 px-3.5 py-2 text-xs font-semibold text-[#FACC15] shadow-lg backdrop-blur transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
          <span className="capitalize">Change Shot ({activeStrokeLabel})</span>
        </button>

        <button
          type="button"
          onClick={board.resetRally}
          aria-label="Reset Rally"
          className="pointer-events-auto flex min-h-[48px] min-w-[48px] items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/95 px-3.5 py-2 text-xs font-semibold text-slate-100 shadow-lg backdrop-blur transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Reset Rally</span>
        </button>
      </div>

      <CoachingPeekBar
        recommendation={board.recommendation}
        activeRank={board.activeRank}
        language={board.language}
        isExpanded={board.isDrawerExpanded}
        offlineState={offline.statusState}
        latencyMs={board.latencyMs}
        onToggleExpand={() =>
          board.setIsDrawerExpanded((prev) => !prev)
        }
        onSelectRank={board.setActiveRank}
      />

      <RadialStrokeWheel
        isOpen={board.isWheelOpen}
        selectedCode={board.query.incoming_core_type_code}
        onSelect={board.selectStroke}
        onClose={() => board.setIsWheelOpen(false)}
      />

      <SettingsDrawer
        isOpen={board.isSettingsOpen}
        actingScore={board.query.acting_score}
        opponentScore={board.query.opponent_score}
        ballRound={board.query.ball_round}
        incomingCode={board.query.incoming_core_type_code}
        language={board.language}
        theme={board.theme}
        independentShuttle={board.independentShuttle}
        offlineState={offline.statusState}
        latencyMs={board.latencyMs}
        updateAvailable={offline.updateAvailable}
        telemetryOptIn={board.telemetryOptIn}
        remoteModelVersion={board.remoteModelVersion}
        isCalibrated={isCalibrated}
        voiceEnabled={board.voiceEnabled}
        voiceStatus={board.voiceStatus}
        weaknessCount={board.weaknessProfile.totalLogged}
        onToggleVoice={board.toggleVoice}
        onTestVoice={board.testVoice}
        onApplyUpdate={offline.applyUpdate}
        onSetTelemetryOptIn={board.setTelemetryOptIn}
        onOpenCalibration={() => {
          board.setIsSettingsOpen(false);
          setIsCalibrationOpen(true);
        }}
        onOpenLiveCamera={() => {
          board.setIsSettingsOpen(false);
          setLiveCameraInitialMode('live');
          setLiveCameraInitialStroke(undefined);
          setIsLiveCameraOpen(true);
        }}
        onOpenVideoAnalysis={() => {
          board.setIsSettingsOpen(false);
          setIsVideoAnalysisOpen(true);
        }}
        onOpenDrillPlan={() => {
          board.setIsSettingsOpen(false);
          setIsDrillPlanOpen(true);
        }}
        onClose={() => board.setIsSettingsOpen(false)}
        onSetActingScore={board.setActingScore}
        onSetOpponentScore={board.setOpponentScore}
        onSetBallRound={board.setBallRound}
        onSelectStroke={board.selectStroke}
        onSetLanguage={board.setLanguage}
        onSetTheme={board.setTheme}
        onSetIndependentShuttle={board.setIndependentShuttle}
        onResetRally={board.resetRally}
        onResetSettings={board.resetSettings}
      />

      {isCalibrationOpen && (
        <Suspense fallback={null}>
          <CourtCalibrationModal
            isOpen={isCalibrationOpen}
            onClose={() => setIsCalibrationOpen(false)}
            onCalibrated={(calibrated) => setIsCalibrated(calibrated)}
          />
        </Suspense>
      )}

      {isLiveCameraOpen && (
        <Suspense fallback={null}>
          <LiveCameraModal
            isOpen={isLiveCameraOpen}
            onClose={() => setIsLiveCameraOpen(false)}
            voiceEnabled={board.voiceEnabled}
            voiceStatus={board.voiceStatus}
            onToggleVoice={board.toggleVoice}
            onTestVoice={board.testVoice}
            initialMode={liveCameraInitialMode}
            initialDrillStroke={liveCameraInitialStroke}
            onOpenCalibration={() => {
              setIsLiveCameraOpen(false);
              setIsCalibrationOpen(true);
            }}
            onRadarUpdate={(update) => {
              board.setPlayerPosition(update.playerX, update.playerY);
              board.setShuttlePosition(update.playerX, update.playerY);
              if (
                update.opponentX !== undefined &&
                update.opponentY !== undefined
              ) {
                board.setOpponentPosition(update.opponentX, update.opponentY);
              }
              if (update.incomingStrokeCode !== undefined) {
                board.selectStroke(update.incomingStrokeCode);
              }
            }}
          />
        </Suspense>
      )}

      {isVideoAnalysisOpen && (
        <Suspense fallback={null}>
          <VideoAnalysisModal
            isOpen={isVideoAnalysisOpen}
            onClose={() => setIsVideoAnalysisOpen(false)}
            onLoadTimelineEvent={(event) => {
              board.setBallRound(event.ball_round);
              board.selectStroke(event.incoming_core_type_code);
              board.setPlayerPosition(event.player_x_m, event.player_y_m);
              board.setOpponentPosition(event.opponent_x_m, event.opponent_y_m);
              board.setShuttlePosition(
                event.incoming_landing_x_m,
                event.incoming_landing_y_m
              );
            }}
          />
        </Suspense>
      )}

      {isDrillPlanOpen && (
        <Suspense fallback={null}>
          <DrillPlanModal
            isOpen={isDrillPlanOpen}
            profile={board.weaknessProfile}
            language={board.language}
            onClose={() => setIsDrillPlanOpen(false)}
            onResetProfile={board.resetWeaknessProfile}
            onStartDrillMode={(strokeCode) => {
              setIsDrillPlanOpen(false);
              if (!board.voiceEnabled) {
                board.toggleVoice(true);
              }
              setLiveCameraInitialMode('drill');
              setLiveCameraInitialStroke(strokeCode);
              setIsLiveCameraOpen(true);
            }}
          />
        </Suspense>
      )}
    </main>
  );
}
