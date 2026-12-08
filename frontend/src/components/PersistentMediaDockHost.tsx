import { useCallback } from 'react';
import type { VideoTimelineEvent } from '../api/tier2Client';
import type { VoiceStatus } from '../audio/voiceCoach';
import type { LiveRadarUpdate } from '../hooks/useLivePerception';
import type {
  CameraLaunchRequest,
  MediaDockMode,
  MediaDockState,
} from '../hooks/useMediaDockController';
import type { HomographyMatrix } from '../perception/homography';
import type { CourtTheme, Language } from '../types/tactical';
import { COURT } from '../utils/courtGeometry';
import { LiveCameraDock } from './LiveCameraDock';
import { VideoAnalysisDock } from './VideoAnalysisDock';

export interface PersistentMediaDockHostProps {
  activeMode: MediaDockMode;
  dockState: MediaDockState;
  cameraLaunch: CameraLaunchRequest;
  homography: HomographyMatrix | null;
  theme: CourtTheme;
  language: Language;
  voiceEnabled: boolean;
  voiceStatus: VoiceStatus;
  onToggleVoice: (enabled: boolean) => void;
  onTestVoice: () => void;
  onMinimize: () => void;
  onExpand: () => void;
  onClose: () => void;
  onOpenCalibration: () => void;
  onRadarUpdate: (update: LiveRadarUpdate) => void;
}

export function PersistentMediaDockHost({
  activeMode,
  dockState,
  cameraLaunch,
  homography,
  theme,
  language,
  voiceEnabled,
  voiceStatus,
  onToggleVoice,
  onTestVoice,
  onMinimize,
  onExpand,
  onClose,
  onOpenCalibration,
  onRadarUpdate,
}: PersistentMediaDockHostProps) {
  const handleLoadTimelineEvent = useCallback(
    (event: VideoTimelineEvent) => {
      // VideoTimelineEvent uses top-down Y (0 = far baseline, 6.7 = net, 13.4 = near baseline).
      // TacticalBoard uses bottom-up Y (0 = near baseline, 6.7 = net, 13.4 = far baseline).
      const toBoardY = (yM: number) => Number((COURT.lengthM - yM).toFixed(2));
      onRadarUpdate({
        playerX: event.player_x_m,
        playerY: toBoardY(event.player_y_m),
        shuttleX: event.incoming_landing_x_m,
        shuttleY: toBoardY(event.incoming_landing_y_m),
        opponentX: event.opponent_x_m,
        opponentY: toBoardY(event.opponent_y_m),
        incomingStrokeCode: event.incoming_core_type_code,
        ballRound: event.ball_round,
      });
    },
    [onRadarUpdate]
  );

  if (activeMode === 'none') {
    return null;
  }

  return (
    <div data-testid="media-dock-host" className="w-full">
      {activeMode === 'camera' && (
        <LiveCameraDock
          dockState={dockState}
          homography={homography}
          launchRequest={cameraLaunch}
          theme={theme}
          language={language}
          voiceEnabled={voiceEnabled}
          voiceStatus={voiceStatus}
          onToggleVoice={onToggleVoice}
          onTestVoice={onTestVoice}
          onMinimize={onMinimize}
          onExpand={onExpand}
          onClose={onClose}
          onOpenCalibration={onOpenCalibration}
          onRadarUpdate={onRadarUpdate}
        />
      )}

      {activeMode === 'video' && (
        <VideoAnalysisDock
          dockState={dockState}
          theme={theme}
          language={language}
          onMinimize={onMinimize}
          onExpand={onExpand}
          onClose={onClose}
          onLoadTimelineEvent={handleLoadTimelineEvent}
        />
      )}
    </div>
  );
}
