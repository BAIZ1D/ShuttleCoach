import { Suspense, lazy, useRef, useState } from 'react';
import { LayoutGrid, Loader2, RotateCcw } from 'lucide-react';
import { AudioCueBanner } from './components/AudioCueBanner';
import { CoachingPeekBar } from './components/CoachingPeekBar';
import { CourtCanvas } from './components/CourtCanvas';
import { CourtOverlay } from './components/CourtOverlay';
import { InlineQuickShotStrip } from './components/InlineQuickShotStrip';
import { RadialStrokeWheel } from './components/RadialStrokeWheel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TopCornerControls } from './components/TopCornerControls';
import { useCourtPointers } from './hooks/useCourtPointers';
import { useMediaDockController } from './hooks/useMediaDockController';
import { useOfflineStatus } from './hooks/useOfflineStatus';
import { useTacticalBoard } from './hooks/useTacticalBoard';
import { t } from './i18n/translations';
import {
  loadStoredHomography,
  type HomographyMatrix,
} from './perception/homography';
import { getChromeTokens } from './utils/themeTokens';

const CourtCalibrationModal = lazy(() =>
  import('./components/CourtCalibrationModal').then((m) => ({
    default: m.CourtCalibrationModal,
  }))
);

const PersistentMediaDockHost = lazy(() =>
  import('./components/PersistentMediaDockHost').then((m) => ({
    default: m.PersistentMediaDockHost,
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
  const dock = useMediaDockController();
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [isDrillPlanOpen, setIsDrillPlanOpen] = useState(false);
  const [homography, setHomography] = useState<HomographyMatrix | null>(
    () => loadStoredHomography()?.matrix ?? null
  );
  const isCalibrated = homography !== null;

  const pointerHandlers = useCourtPointers({
    svgRef,
    onMovePlayer: board.setPlayerPosition,
    onMoveOpponent: board.setOpponentPosition,
    onMoveShuttle: board.setShuttlePosition,
  });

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

      {/* Row 2: PersistentMediaDockHost slot */}
      <div
        data-testid="media-dock-slot"
        className="shrink-0 z-20 w-full empty:hidden"
      >
        {dock.activeMode !== 'none' && (
          <Suspense
            fallback={
              <div
                data-testid="media-dock-loading"
                className={`min-h-[48px] w-full border-b px-3 py-2 flex items-center gap-2 ${chrome.surfaceBar}`}
              >
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span className={`text-sm ${chrome.textSecondary}`}>
                  {t('dock.loading', board.language)}
                </span>
              </div>
            }
          >
            <PersistentMediaDockHost
              activeMode={dock.activeMode}
              dockState={dock.dockState}
              cameraLaunch={dock.cameraLaunch}
              homography={homography}
              theme={board.theme}
              language={board.language}
              voiceEnabled={board.voiceEnabled}
              voiceStatus={board.voiceStatus}
              onToggleVoice={board.toggleVoice}
              onTestVoice={board.testVoice}
              onMinimize={dock.minimize}
              onExpand={dock.expand}
              onClose={dock.close}
              onOpenCalibration={() => {
                if (dock.activeMode === 'camera') {
                  dock.minimize();
                }
                setIsCalibrationOpen(true);
              }}
              onRadarUpdate={board.applyRadarUpdate}
            />
          </Suspense>
        )}
      </div>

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

      {/* Row 4 Action Strip: Inline quick shot strip + pinned All & Reset Rally */}
      <div
        data-testid="court-action-strip"
        className="shrink-0 z-20 flex w-full items-center gap-2 px-3 pb-1"
      >
        <InlineQuickShotStrip
          selectedCode={board.query.incoming_core_type_code}
          theme={board.theme}
          language={board.language}
          onSelect={board.selectStroke}
        />

        <button
          type="button"
          data-testid="open-shot-sheet-btn"
          onClick={() => board.setIsWheelOpen(true)}
          aria-label={t('action.openAllShotsAria', board.language)}
          className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold shadow-sm backdrop-blur transition focus:outline-none focus-visible:ring-2 ${chrome.surfacePill} ${actionPillHover} ${chrome.focusRing}`}
        >
          <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('action.allShots', board.language)}</span>
        </button>

        <button
          type="button"
          data-testid="reset-rally-btn"
          onClick={board.resetRally}
          aria-label={t('action.resetRally', board.language)}
          className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold shadow-sm backdrop-blur transition focus:outline-none focus-visible:ring-2 ${chrome.surfacePill} ${actionPillHover} ${chrome.focusRing}`}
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
        activeDockMode={dock.activeMode}
        voiceEnabled={board.voiceEnabled}
        voiceStatus={board.voiceStatus}
        weaknessCount={board.weaknessProfile.totalLogged}
        onToggleVoice={board.toggleVoice}
        onTestVoice={board.testVoice}
        onApplyUpdate={offline.applyUpdate}
        onSetTelemetryOptIn={board.setTelemetryOptIn}
        onOpenCalibration={() => {
          board.setIsSettingsOpen(false);
          if (dock.activeMode === 'camera') {
            dock.minimize();
          }
          setIsCalibrationOpen(true);
        }}
        onOpenLiveCamera={() => {
          board.setIsSettingsOpen(false);
          dock.openCamera();
        }}
        onOpenVideoAnalysis={() => {
          board.setIsSettingsOpen(false);
          dock.openVideo();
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
            onCalibrated={() =>
              setHomography(loadStoredHomography()?.matrix ?? null)
            }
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
              dock.openCamera({ mode: 'drill', drillStroke: strokeCode });
            }}
          />
        </Suspense>
      )}
    </main>
  );
}
