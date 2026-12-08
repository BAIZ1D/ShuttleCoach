import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_MATCH_TIMELINE } from '../api/tier2Client';
import type { HomographyMatrix } from '../perception/homography';
import {
  PersistentMediaDockHost,
  type PersistentMediaDockHostProps,
} from './PersistentMediaDockHost';

vi.mock('../perception/poseTracker', () => ({
  PoseTracker: class MockPoseTracker {
    init = vi.fn().mockResolvedValue(undefined);
    isInitialized = vi.fn().mockReturnValue(false);
    setMode = vi.fn().mockResolvedValue(undefined);
    detectForVideo = vi.fn().mockReturnValue([]);
    close = vi.fn();
  },
}));

const IDENTITY_HOMOGRAPHY: HomographyMatrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];

function makeProps(
  overrides: Partial<PersistentMediaDockHostProps> = {}
): PersistentMediaDockHostProps {
  return {
    activeMode: 'camera',
    dockState: 'expanded',
    cameraLaunch: { id: 0 },
    homography: null,
    theme: 'green',
    language: 'en',
    voiceEnabled: false,
    voiceStatus: 'ready',
    onToggleVoice: vi.fn(),
    onTestVoice: vi.fn(),
    onMinimize: vi.fn(),
    onExpand: vi.fn(),
    onClose: vi.fn(),
    onOpenCalibration: vi.fn(),
    onRadarUpdate: vi.fn(),
    ...overrides,
  };
}

function createMockCameraEnvironment() {
  const stopTrack = vi.fn();
  const mockTrack = {
    stop: stopTrack,
    kind: 'video',
    readyState: 'live',
  } as unknown as MediaStreamTrack;

  const mockStream = {
    getTracks: () => [mockTrack],
    getVideoTracks: () => [mockTrack],
  } as unknown as MediaStream;

  const getUserMedia = vi.fn().mockResolvedValue(mockStream);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });

  return { stopTrack, getUserMedia, mockStream };
}

describe('PersistentMediaDockHost', () => {
  const originalMediaDevices = navigator.mediaDevices;

  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    vi.restoreAllMocks();
  });

  it('preserves Object.is <video> DOM identity across expanded -> minimized -> expanded transitions', () => {
    const props = makeProps({ activeMode: 'camera', dockState: 'expanded' });
    const { rerender } = render(<PersistentMediaDockHost {...props} />);

    expect(screen.getByTestId('media-dock-host')).toBeInTheDocument();
    const videoBefore = screen.getByTestId('live-camera-video');

    rerender(<PersistentMediaDockHost {...props} dockState="minimized" />);
    const videoMinimized = screen.getByTestId('live-camera-video');
    expect(Object.is(videoBefore, videoMinimized)).toBe(true);

    rerender(<PersistentMediaDockHost {...props} dockState="expanded" />);
    const videoAfter = screen.getByTestId('live-camera-video');
    expect(Object.is(videoBefore, videoAfter)).toBe(true);
  });

  it('stops active camera MediaStreamTrack and mounts VideoAnalysisDock when switching camera -> video', async () => {
    const { stopTrack, getUserMedia } = createMockCameraEnvironment();
    const props = makeProps({ activeMode: 'camera', dockState: 'expanded' });
    const { rerender } = render(<PersistentMediaDockHost {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /Start Live Camera/i }));

    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
        /Tracking Live/i
      );
    });

    expect(stopTrack).not.toHaveBeenCalled();

    rerender(<PersistentMediaDockHost {...props} activeMode="video" />);

    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('video-analysis-dock')).toBeInTheDocument();
    expect(screen.queryByTestId('live-camera-video')).not.toBeInTheDocument();
  });

  it('hot-applies updated homography matrix without stopping camera tracks or re-invoking getUserMedia', async () => {
    const { stopTrack, getUserMedia } = createMockCameraEnvironment();
    const props = makeProps({
      activeMode: 'camera',
      dockState: 'expanded',
      homography: null,
    });
    const { rerender } = render(<PersistentMediaDockHost {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /Start Live Camera/i }));

    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
        /Tracking Live/i
      );
    });

    rerender(
      <PersistentMediaDockHost {...props} homography={IDENTITY_HOMOGRAPHY} />
    );

    expect(stopTrack).not.toHaveBeenCalled();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /Tracking Live/i
    );
  });

  it('converts top-down video Y to bottom-up board Y for SAMPLE_MATCH_TIMELINE[0] and [1] without net clamping', () => {
    const onRadarUpdate = vi.fn();
    const onMinimize = vi.fn();
    const props = makeProps({
      activeMode: 'video',
      dockState: 'expanded',
      onRadarUpdate,
      onMinimize,
    });

    const { rerender } = render(<PersistentMediaDockHost {...props} />);

    fireEvent.click(
      screen.getByRole('button', { name: /Try Offline Sample Rally/i })
    );

    const firstEvent = SAMPLE_MATCH_TIMELINE[0];
    expect(onRadarUpdate).toHaveBeenCalledTimes(1);
    expect(onRadarUpdate).toHaveBeenCalledWith({
      playerX: firstEvent.player_x_m,
      playerY: 3.6,
      shuttleX: firstEvent.incoming_landing_x_m,
      shuttleY: 4.65,
      opponentX: firstEvent.opponent_x_m,
      opponentY: 9.8,
      incomingStrokeCode: firstEvent.incoming_core_type_code,
      ballRound: firstEvent.ball_round,
    });
    expect(onMinimize).toHaveBeenCalledTimes(1);

    // Step to SAMPLE_MATCH_TIMELINE[1] (deep rearcourt player_y_m=12.1, opponent_y_m=3.3)
    rerender(<PersistentMediaDockHost {...props} dockState="minimized" />);
    fireEvent.click(screen.getByTestId('stepper-next'));

    const secondEvent = SAMPLE_MATCH_TIMELINE[1];
    expect(onRadarUpdate).toHaveBeenLastCalledWith({
      playerX: secondEvent.player_x_m,
      playerY: 1.3,
      shuttleX: secondEvent.incoming_landing_x_m,
      shuttleY: 1.0,
      opponentX: secondEvent.opponent_x_m,
      opponentY: 10.1,
      incomingStrokeCode: secondEvent.incoming_core_type_code,
      ballRound: secondEvent.ball_round,
    });
  });
});
