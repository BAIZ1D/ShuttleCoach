import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { HomographyMatrix } from './homography';

const {
  mockForVisionTasks,
  mockCreateFromOptions,
  mockDetectForVideo,
  mockClose,
} = vi.hoisted(() => ({
  mockForVisionTasks: vi.fn(),
  mockCreateFromOptions: vi.fn(),
  mockDetectForVideo: vi.fn(),
  mockClose: vi.fn(),
}));

vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: {
    forVisionTasks: mockForVisionTasks,
  },
  PoseLandmarker: {
    createFromOptions: mockCreateFromOptions,
  },
}));

import {
  PoseTracker,
  POSE_LANDMARK_INDEX,
  extractPlayerKinematics,
  type NormalizedLandmarkLike,
} from './poseTracker';

// Identity-like homography mapping pixels (0..518, 0..1340) -> (xM, yM) = (u/100, v/100)
const SCALE_H: HomographyMatrix = [0.01, 0, 0, 0, 0.01, 0, 0, 0, 1];

function makeLandmarks(
  overrides: Partial<Record<number, NormalizedLandmarkLike>> = {}
): NormalizedLandmarkLike[] {
  const arr: NormalizedLandmarkLike[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.95,
  }));
  // Default shoulders at y=0.4, wrists below at y=0.6, ankles at y=0.8
  arr[POSE_LANDMARK_INDEX.LEFT_SHOULDER] = { x: 0.45, y: 0.4, visibility: 0.99 };
  arr[POSE_LANDMARK_INDEX.RIGHT_SHOULDER] = { x: 0.55, y: 0.4, visibility: 0.99 };
  arr[POSE_LANDMARK_INDEX.LEFT_WRIST] = { x: 0.42, y: 0.6, visibility: 0.99 };
  arr[POSE_LANDMARK_INDEX.RIGHT_WRIST] = { x: 0.58, y: 0.6, visibility: 0.99 };
  arr[POSE_LANDMARK_INDEX.LEFT_ANKLE] = { x: 0.46, y: 0.8, visibility: 0.99 };
  arr[POSE_LANDMARK_INDEX.RIGHT_ANKLE] = { x: 0.54, y: 0.8, visibility: 0.99 };

  for (const [idxStr, lm] of Object.entries(overrides)) {
    const idx = Number(idxStr);
    if (lm) arr[idx] = lm;
  }
  return arr;
}

describe('extractPlayerKinematics', () => {
  it('projects ankle midpoint via pixelToCourtMeters and classifies underhand vs overhead', () => {
    const underhand = makeLandmarks();
    const resUnder = extractPlayerKinematics(underhand, 518, 1340, SCALE_H);
    expect(resUnder).not.toBeNull();
    expect(resUnder!.ankleU).toBeCloseTo(259, 4);
    expect(resUnder!.ankleV).toBeCloseTo(1072, 4);
    expect(resUnder!.xM).toBeCloseTo(2.59, 4);
    expect(resUnder!.yM).toBeCloseTo(10.72, 4);
    expect(resUnder!.hitHeight).toBe(2);
    expect(resUnder!.wristsPx).toHaveLength(2);

    // Raise right wrist above shoulder (y = 0.2 < 0.4) -> overhead (1)
    const overhead = makeLandmarks({
      [POSE_LANDMARK_INDEX.RIGHT_WRIST]: { x: 0.6, y: 0.2, visibility: 0.95 },
    });
    const resOver = extractPlayerKinematics(overhead, 518, 1340, SCALE_H);
    expect(resOver).not.toBeNull();
    expect(resOver!.hitHeight).toBe(1);
  });

  it('returns null safely on partial poses or non-finite ankle coordinates', () => {
    expect(extractPlayerKinematics([], 640, 480, SCALE_H)).toBeNull();

    const nanAnkle = makeLandmarks({
      [POSE_LANDMARK_INDEX.LEFT_ANKLE]: { x: Number.NaN, y: 0.8 },
    });
    expect(extractPlayerKinematics(nanAnkle, 640, 480, SCALE_H)).toBeNull();

    expect(extractPlayerKinematics(makeLandmarks(), 0, 480, SCALE_H)).toBeNull();
  });
});

describe('PoseTracker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockForVisionTasks.mockResolvedValue({ wasm: 'mock-fileset' });
    mockCreateFromOptions.mockResolvedValue({
      detectForVideo: mockDetectForVideo,
      close: mockClose,
    });
    mockDetectForVideo.mockReturnValue({ landmarks: [] });
  });

  it('does not eagerly load MediaPipe on module import until init() is called', () => {
    const tracker = new PoseTracker();
    expect(tracker.isInitialized()).toBe(false);
    expect(mockForVisionTasks).not.toHaveBeenCalled();
    expect(mockCreateFromOptions).not.toHaveBeenCalled();
  });

  it('configures numPoses: 2 for live mode and numPoses: 1 for drill mode', async () => {
    const tracker = new PoseTracker();
    await tracker.init('live');

    const base = import.meta.env.BASE_URL;
    expect(tracker.isInitialized()).toBe(true);
    expect(mockForVisionTasks).toHaveBeenCalledWith(`${base}mediapipe/wasm`);
    expect(mockCreateFromOptions).toHaveBeenCalledWith(
      { wasm: 'mock-fileset' },
      expect.objectContaining({
        runningMode: 'VIDEO',
        numPoses: 2,
        baseOptions: expect.objectContaining({
          delegate: 'GPU',
          modelAssetPath: `${base}models/pose_landmarker_lite.task`,
        }),
      })
    );

    await tracker.setMode('drill');
    expect(mockClose).toHaveBeenCalledTimes(1);
    expect(mockCreateFromOptions).toHaveBeenLastCalledWith(
      { wasm: 'mock-fileset' },
      expect.objectContaining({
        runningMode: 'VIDEO',
        numPoses: 1,
      })
    );

    tracker.close();
    expect(tracker.isInitialized()).toBe(false);
    expect(mockClose).toHaveBeenCalledTimes(2);
  });

  it('falls back from GPU to CPU delegate if WebGL/GPU initialization throws', async () => {
    mockCreateFromOptions
      .mockRejectedValueOnce(new Error('WebGL context lost'))
      .mockResolvedValueOnce({
        detectForVideo: mockDetectForVideo,
        close: mockClose,
      });

    const tracker = new PoseTracker();
    await tracker.init('live');

    expect(tracker.isInitialized()).toBe(true);
    expect(mockCreateFromOptions).toHaveBeenCalledTimes(2);
    expect(mockCreateFromOptions).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({
        baseOptions: expect.objectContaining({ delegate: 'GPU' }),
      })
    );
    expect(mockCreateFromOptions).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      expect.objectContaining({
        baseOptions: expect.objectContaining({ delegate: 'CPU' }),
      })
    );
  });

  it('detectForVideo extracts kinematics for detected poses', async () => {
    mockDetectForVideo.mockReturnValue({
      landmarks: [makeLandmarks()],
    });

    const tracker = new PoseTracker();
    await tracker.init('drill');

    const fakeVideo = {
      videoWidth: 518,
      videoHeight: 1340,
      readyState: 2,
    } as HTMLVideoElement;

    const results = tracker.detectForVideo(fakeVideo, 1000, SCALE_H);
    expect(results).toHaveLength(1);
    expect(results[0].xM).toBeCloseTo(2.59, 4);
    expect(results[0].yM).toBeCloseTo(10.72, 4);
  });
});
