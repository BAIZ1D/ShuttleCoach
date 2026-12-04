import { Suspense, lazy, useRef, useState } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';
import { AudioCueBanner } from './components/AudioCueBanner';
import { CoachingPeekBar } from './components/CoachingPeekBar';
import { CourtCanvas } from './components/CourtCanvas';
import { CourtOverlay } from './components/CourtOverlay';
import { RadialStrokeWheel } from './components/RadialStrokeWheel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TopCornerControls } from './components/TopCornerControls';
import { useCourtPointers } from './hooks/useCourtPointers';
import { useOfflineStatus } from './hooks/useOfflineStatus';
import { useTacticalBoard } from './hooks/useTacticalBoard';
import { getLocalizedStrokeName, t } from './i18n/translations';
import { loadStoredHomography } from './perception/homography';
import { getChromeTokens } from './utils/themeTokens';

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

  const activeStrokeLabel = getLocalizedStrokeName(
    board.query.incoming_core_type_code,
    board.language
  );

  const chrome = getChromeTokens(board.theme);
  const allCandidates = board.recommendation
    ? [board.recommendation.primary, ...board.recommendation.alternatives]
    : [];
  const activeCandidate =
    allCandidates.find((c) => c.rank === board.activeRank) ??
    board.recommendation?.primary ??
    null;
  const activeTargetZone = activeCandidate?.landing_zone ?? null;
  const actionPillHover =
    board.theme === 'dark' ? 'hover:bg-slate-800' : 'hover:bg-white';

  return (
    <main
      className={`h-[100dvh] w-full overflow-hidden relative select-none flex flex-col ${chrome.appBg}`}
    >
      <TopCornerControls
        persona={board.query.persona}
        offlineState={offline.statusState}
        theme={board.theme}
        language={board.language}
        onSelectPersona={board.setPersona}
        onOpenSettings={() => board.setIsSettingsOpen(true)}
      />

      {/* Row 2: Reserved empty anchor for Phase 17 PersistentMediaDockHost */}
      <div
        data-testid="media-dock-slot"
        className="shrink-0 z-10 w-full empty:hidden"
      />

      <AudioCueBanner
        cue={board.activeAudioCue}
        theme={board.theme}
        language={board.language}
      />

      {/* Row 3: Auto-sizing Court Stage (Primary Focal Point) */}
      <div
        data-testid="court-stage"
        className="relative z-10 flex-1 min-h-0 w-full px-2 flex items-center justify-center"
      >
        <CourtCanvas
          svgRef={svgRef}
          theme={board.theme}
          language={board.language}
          query={board.query}
          independentShuttle={board.independentShuttle}
          activeTargetZone={activeTargetZone}
          pointerHandlers={pointerHandlers}
        >
          <CourtOverlay
            recommendation={board.recommendation}
            activeRank={board.activeRank}
            playerX={board.query.player_x_m}
            playerY={board.query.player_y_m}
            opponentX={board.query.opponent_x_m}
            opponentY={board.query.opponent_y_m}
            incomingStrokeCode={board.query.incoming_core_type_code}
            language={board.language}
            shuttleX={board.query.incoming_landing_x_m}
            shuttleY={board.query.incoming_landing_y_m}
            onSelectRank={board.setActiveRank}
          />
        </CourtCanvas>
      </div>

      {/* Row 4 Action Strip: Single surviving Change Shot & Reset Rally controls */}
      <div
        data-testid="court-action-strip"
        className="shrink-0 z-20 flex w-full items-center justify-between gap-2 px-3 pb-2"
      >
        <button
          type="button"
          onClick={() => board.setIsWheelOpen(true)}
          className={`flex min-h-[48px] min-w-0 flex-1 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur transition focus:outline-none focus-visible:ring-2 ${chrome.surfacePill} ${actionPillHover} ${chrome.focusRing}`}
        >
          <Crosshair
            className={`h-4 w-4 shrink-0 ${
              board.theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
            }`}
            aria-hidden="true"
          />
          <span className="truncate">
            {t('action.changeShot', board.language)} · {activeStrokeLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={board.resetRally}
          aria-label={t('action.resetRally', board.language)}
          className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur transition focus:outline-none focus-visible:ring-2 ${chrome.surfacePill} ${actionPillHover} ${chrome.focusRing}`}
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {t('action.resetRally', board.language)}
          </span>
        </button>
      </div>

      <CoachingPeekBar
        recommendation={board.recommendation}
        activeRank={board.activeRank}
        language={board.language}
        theme={board.theme}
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
        theme={board.theme}
        language={board.language}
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
            language={board.language}
            onClose={() => setIsCalibrationOpen(false)}
            onCalibrated={(calibrated) => setIsCalibrated(calibrated)}
          />
        </Suspense>
      )}

      {isLiveCameraOpen && (
        <Suspense fallback={null}>
          <LiveCameraModal
            isOpen={isLiveCameraOpen}
            language={board.language}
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
              board.applyRadarUpdate(update);
            }}
          />
        </Suspense>
      )}

      {isVideoAnalysisOpen && (
        <Suspense fallback={null}>
          <VideoAnalysisModal
            isOpen={isVideoAnalysisOpen}
            language={board.language}
            onClose={() => setIsVideoAnalysisOpen(false)}
            onLoadTimelineEvent={(event) => {
              board.applyRadarUpdate({
                playerX: event.player_x_m,
                playerY: event.player_y_m,
                shuttleX: event.incoming_landing_x_m,
                shuttleY: event.incoming_landing_y_m,
                opponentX: event.opponent_x_m,
                opponentY: event.opponent_y_m,
                incomingStrokeCode: event.incoming_core_type_code,
                ballRound: event.ball_round,
              });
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
