import { pixelToCourtMeters, type HomographyMatrix } from './homography';

export const POSE_LANDMARK_INDEX = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

const BASE_URL = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/');

export const DEFAULT_WASM_BASE_PATH = `${BASE_URL}mediapipe/wasm`;
export const DEFAULT_POSE_MODEL_PATH = `${BASE_URL}models/pose_landmarker_lite.task`;

export type PoseTrackingMode = 'live' | 'drill';

export interface NormalizedLandmarkLike {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface ExtractedPlayerKinematics {
  xM: number;
  yM: number;
  ankleU: number;
  ankleV: number;
  wristsPx: Array<{ u: number; v: number }>;
  hitHeight: 1 | 2;
}

export interface PoseTrackerInitOptions {
  wasmBasePath?: string;
  modelAssetPath?: string;
}

interface PoseLandmarkerLike {
  detectForVideo(
    video: HTMLVideoElement,
    timestampMs: number
  ): { landmarks?: NormalizedLandmarkLike[][] };
  close(): void;
}

function isFiniteLandmark(
  lm: NormalizedLandmarkLike | undefined
): lm is NormalizedLandmarkLike {
  return (
    lm !== undefined &&
    lm !== null &&
    typeof lm.x === 'number' &&
    typeof lm.y === 'number' &&
    Number.isFinite(lm.x) &&
    Number.isFinite(lm.y)
  );
}

function isVisible(lm: NormalizedLandmarkLike): boolean {
  return lm.visibility === undefined || !Number.isFinite(lm.visibility)
    ? true
    : lm.visibility >= 0.2;
}

/**
 * Extract ankle midpoint projected to BWF court meters via homography H,
 * wrist pixel coordinates, and overhead (1) vs underhand (2) hit height.
 */
export function extractPlayerKinematics(
  landmarks: ReadonlyArray<NormalizedLandmarkLike>,
  frameWidth: number,
  frameHeight: number,
  H: HomographyMatrix
): ExtractedPlayerKinematics | null {
  if (
    !Array.isArray(landmarks) ||
    !Number.isFinite(frameWidth) ||
    !Number.isFinite(frameHeight) ||
    frameWidth <= 0 ||
    frameHeight <= 0
  ) {
    return null;
  }

  const leftAnkle = landmarks[POSE_LANDMARK_INDEX.LEFT_ANKLE];
  const rightAnkle = landmarks[POSE_LANDMARK_INDEX.RIGHT_ANKLE];
  if (!isFiniteLandmark(leftAnkle) || !isFiniteLandmark(rightAnkle)) {
    return null;
  }

  const ankleU = ((leftAnkle.x + rightAnkle.x) * 0.5) * frameWidth;
  const ankleV = ((leftAnkle.y + rightAnkle.y) * 0.5) * frameHeight;
  if (!Number.isFinite(ankleU) || !Number.isFinite(ankleV)) {
    return null;
  }

  let projected: { xM: number; yM: number };
  try {
    projected = pixelToCourtMeters(H, ankleU, ankleV);
  } catch {
    return null;
  }

  const wristsPx: Array<{ u: number; v: number }> = [];
  const leftWrist = landmarks[POSE_LANDMARK_INDEX.LEFT_WRIST];
  const rightWrist = landmarks[POSE_LANDMARK_INDEX.RIGHT_WRIST];

  const candidateWrists: NormalizedLandmarkLike[] = [];
  if (isFiniteLandmark(leftWrist)) {
    wristsPx.push({ u: leftWrist.x * frameWidth, v: leftWrist.y * frameHeight });
    if (isVisible(leftWrist)) candidateWrists.push(leftWrist);
  }
  if (isFiniteLandmark(rightWrist)) {
    wristsPx.push({
      u: rightWrist.x * frameWidth,
      v: rightWrist.y * frameHeight,
    });
    if (isVisible(rightWrist)) candidateWrists.push(rightWrist);
  }

  const leftShoulder = landmarks[POSE_LANDMARK_INDEX.LEFT_SHOULDER];
  const rightShoulder = landmarks[POSE_LANDMARK_INDEX.RIGHT_SHOULDER];
  const shoulderYs: number[] = [];
  if (isFiniteLandmark(leftShoulder)) shoulderYs.push(leftShoulder.y);
  if (isFiniteLandmark(rightShoulder)) shoulderYs.push(rightShoulder.y);

  let hitHeight: 1 | 2 = 2;
  if (shoulderYs.length > 0 && candidateWrists.length > 0) {
    const meanShoulderY =
      shoulderYs.reduce((acc, y) => acc + y, 0) / shoulderYs.length;
    if (candidateWrists.some((wrist) => wrist.y < meanShoulderY)) {
      hitHeight = 1;
    }
  }

  return {
    xM: projected.xM,
    yM: projected.yM,
    ankleU,
    ankleV,
    wristsPx,
    hitHeight,
  };
}

/**
 * Lazy-loaded MediaPipe PoseLandmarker Lite wrapper.
 * Dynamically imports `@mediapipe/tasks-vision` only inside `init()`.
 */
export class PoseTracker {
  private landmarker: PoseLandmarkerLike | null = null;
  private mode: PoseTrackingMode = 'live';
  private wasmBasePath = DEFAULT_WASM_BASE_PATH;
  private modelAssetPath = DEFAULT_POSE_MODEL_PATH;

  async init(
    mode: PoseTrackingMode,
    options?: PoseTrackerInitOptions
  ): Promise<void> {
    this.close();

    this.mode = mode;
    if (options?.wasmBasePath) {
      this.wasmBasePath = options.wasmBasePath;
    }
    if (options?.modelAssetPath) {
      this.modelAssetPath = options.modelAssetPath;
    }

    const visionModule = await import('@mediapipe/tasks-vision');
    const fileset = await visionModule.FilesetResolver.forVisionTasks(
      this.wasmBasePath
    );

    const numPoses = mode === 'live' ? 2 : 1;

    try {
      this.landmarker = (await visionModule.PoseLandmarker.createFromOptions(
        fileset,
        {
          baseOptions: {
            modelAssetPath: this.modelAssetPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses,
        }
      )) as unknown as PoseLandmarkerLike;
    } catch {
      this.landmarker = (await visionModule.PoseLandmarker.createFromOptions(
        fileset,
        {
          baseOptions: {
            modelAssetPath: this.modelAssetPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses,
        }
      )) as unknown as PoseLandmarkerLike;
    }
  }

  async setMode(mode: PoseTrackingMode): Promise<void> {
    if (this.landmarker && this.mode === mode) {
      return;
    }
    await this.init(mode);
  }

  detectForVideo(
    video: HTMLVideoElement,
    timestampMs: number,
    H: HomographyMatrix
  ): ExtractedPlayerKinematics[] {
    if (
      !this.landmarker ||
      !video ||
      video.videoWidth <= 0 ||
      video.videoHeight <= 0 ||
      !Number.isFinite(timestampMs)
    ) {
      return [];
    }

    const result = this.landmarker.detectForVideo(video, timestampMs);
    const poses = result?.landmarks;
    if (!Array.isArray(poses) || poses.length === 0) {
      return [];
    }

    const extracted: ExtractedPlayerKinematics[] = [];
    for (const landmarks of poses) {
      const kinematics = extractPlayerKinematics(
        landmarks,
        video.videoWidth,
        video.videoHeight,
        H
      );
      if (kinematics) {
        extracted.push(kinematics);
      }
    }
    return extracted;
  }

  isInitialized(): boolean {
    return this.landmarker !== null;
  }

  close(): void {
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } finally {
        this.landmarker = null;
      }
    }
  }
}
