import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CORE_CLASSES,
  STROKE_OPTIONS,
  T_POINTS,
} from '../config/policyConfig';
import { onnxPredictor } from '../engine/onnxPredictor';
import { pixelToCourtMeters, type HomographyMatrix } from '../perception/homography';
import { buildKinematicFeatures } from '../perception/kinematicClassifier';
import {
  PoseTracker,
  type ExtractedPlayerKinematics,
} from '../perception/poseTracker';
import {
  detectShuttleCandidate,
  HitInflectionDetector,
  ShuttleKalmanTracker,
} from '../perception/shuttleTracker';

export type PerceptionMode = 'live' | 'drill';
export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'demo';

export interface LiveRadarUpdate {
  playerX: number;
  playerY: number;
  shuttleX?: number;
  shuttleY?: number;
  opponentX?: number;
  opponentY?: number;
  incomingStrokeCode?: number;
  ballRound?: number;
}

export interface UseLivePerceptionOptions {
  homography: HomographyMatrix | null;
  onRadarUpdate: (update: LiveRadarUpdate) => void;
  predictor?: Pick<typeof onnxPredictor, 'classifyKinematic'>;
}

const OFFSCREEN_WIDTH = 320;
const OFFSCREEN_HEIGHT = 180;
const DEMO_TICK_MS = 120;
const DRILL_EMIT_MIN_INTERVAL_MS = 150;
const DRILL_EMIT_MIN_DISTANCE_M = 0.12;

export function shouldEmitDrillPose(
  nowMs: number,
  lastEmitMs: number,
  nextPos: { xM: number; yM: number },
  lastPos: { xM: number; yM: number } | null
): boolean {
  if (lastPos === null) {
    return true;
  }
  const elapsed = nowMs - lastEmitMs;
  const dist = Math.hypot(nextPos.xM - lastPos.xM, nextPos.yM - lastPos.yM);
  return (
    elapsed >= DRILL_EMIT_MIN_INTERVAL_MS &&
    dist >= DRILL_EMIT_MIN_DISTANCE_M
  );
}

interface SyntheticDemoFrame {
  u: number;
  v: number;
  playerX: number;
  playerY: number;
  opponentX: number;
  opponentY: number;
  hitHeight: 1 | 2;
}

const DEMO_RALLY_FRAMES: ReadonlyArray<SyntheticDemoFrame> = [
  // Shot 1: far -> near (v increases -> vv > 0)
  { u: 160, v: 24, playerX: 2.59, playerY: 3.35, opponentX: 2.65, opponentY: 10.6, hitHeight: 1 },
  { u: 158, v: 54, playerX: 2.55, playerY: 3.4, opponentX: 2.62, opponentY: 10.5, hitHeight: 1 },
  { u: 154, v: 86, playerX: 2.48, playerY: 3.55, opponentX: 2.6, opponentY: 10.3, hitHeight: 1 },
  { u: 150, v: 118, playerX: 2.35, playerY: 3.75, opponentX: 2.58, opponentY: 10.1, hitHeight: 2 },
  { u: 146, v: 150, playerX: 2.25, playerY: 3.9, opponentX: 2.59, opponentY: 10.05, hitHeight: 2 },
  // Shot 2: near -> far (v decreases -> vv < 0 -> triggers vy_reversal)
  { u: 148, v: 120, playerX: 2.3, playerY: 3.7, opponentX: 2.55, opponentY: 10.1, hitHeight: 2 },
  { u: 155, v: 88, playerX: 2.45, playerY: 3.5, opponentX: 2.45, opponentY: 10.35, hitHeight: 2 },
  { u: 164, v: 56, playerX: 2.55, playerY: 3.4, opponentX: 2.35, opponentY: 10.65, hitHeight: 1 },
  { u: 172, v: 24, playerX: 2.59, playerY: 3.35, opponentX: 2.28, opponentY: 10.9, hitHeight: 1 },
  // Shot 3: far -> near (v increases -> vv > 0 -> triggers vy_reversal)
  { u: 170, v: 56, playerX: 2.62, playerY: 3.3, opponentX: 2.32, opponentY: 10.75, hitHeight: 1 },
  { u: 166, v: 88, playerX: 2.7, playerY: 3.1, opponentX: 2.42, opponentY: 10.45, hitHeight: 1 },
  { u: 162, v: 120, playerX: 2.82, playerY: 2.85, opponentX: 2.52, opponentY: 10.2, hitHeight: 2 },
  { u: 158, v: 152, playerX: 2.9, playerY: 2.7, opponentX: 2.59, opponentY: 10.05, hitHeight: 2 },
];

function resolveStrokeOption(predictedClass: number): {
  code: number;
  label: string;
} {
  const key = String(predictedClass);
  const labelFromCore = CORE_CLASSES[key];
  if (labelFromCore) {
    return { code: predictedClass, label: labelFromCore };
  }
  const found = STROKE_OPTIONS.find((opt) => opt.code === predictedClass);
  if (found) {
    return found;
  }
  return { code: 2, label: CORE_CLASSES['2'] ?? 'clear' };
}

function rgbaToLuma(rgba: Uint8ClampedArray, out: Uint8Array): void {
  const len = out.length;
  for (let i = 0; i < len; i++) {
    const base = i * 4;
    out[i] = (77 * rgba[base] + 150 * rgba[base + 1] + 29 * rgba[base + 2]) >> 8;
  }
}

export function useLivePerception({
  homography,
  onRadarUpdate,
  predictor = onnxPredictor,
}: UseLivePerceptionOptions) {
  const [mode, setModeState] = useState<PerceptionMode>('live');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [playerPos, setPlayerPos] = useState<{ xM: number; yM: number } | null>(
    null
  );
  const [opponentPos, setOpponentPos] = useState<{
    xM: number;
    yM: number;
  } | null>(null);
  const [lastDetectedStroke, setLastDetectedStroke] = useState<{
    code: number;
    label: string;
  } | null>(null);
  const [hitCount, setHitCount] = useState(0);
  const [fps, setFps] = useState(0);
  const [drillFeedStroke, setDrillFeedStrokeState] = useState<number>(2);

  const modeRef = useRef<PerceptionMode>('live');
  const drillFeedStrokeRef = useRef<number>(2);
  const homographyRef = useRef<HomographyMatrix | null>(homography);
  const onRadarUpdateRef = useRef(onRadarUpdate);
  const predictorRef = useRef(predictor);

  homographyRef.current = homography;
  onRadarUpdateRef.current = onRadarUpdate;
  predictorRef.current = predictor;

  const streamRef = useRef<MediaStream | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const demoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const poseTrackerRef = useRef<PoseTracker | null>(null);
  const kalmanRef = useRef<ShuttleKalmanTracker>(new ShuttleKalmanTracker());
  const hitDetectorRef = useRef<HitInflectionDetector>(
    new HitInflectionDetector({ refractoryMs: 400 })
  );
  const sessionTokenRef = useRef(0);
  const playerPosRef = useRef<{ xM: number; yM: number }>({
    xM: T_POINTS.PLAYER_T_X_M,
    yM: T_POINTS.PLAYER_T_Y_M,
  });
  const opponentPosRef = useRef<{ xM: number; yM: number }>({
    xM: T_POINTS.OPPONENT_T_X_M,
    yM: T_POINTS.OPPONENT_T_Y_M,
  });
  const lastDrillEmitMsRef = useRef<number>(0);
  const lastDrillEmitPosRef = useRef<{ xM: number; yM: number } | null>(null);

  const cleanupResources = useCallback(() => {
    sessionTokenRef.current += 1;
    lastDrillEmitMsRef.current = 0;
    lastDrillEmitPosRef.current = null;

    if (rafIdRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (demoTimerRef.current !== null) {
      clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
      videoElRef.current = null;
    }
    if (poseTrackerRef.current) {
      poseTrackerRef.current.close();
      poseTrackerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    cleanupResources();
    setCameraStatus('idle');
    setFps(0);
  }, [cleanupResources]);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const emitClassifiedHit = useCallback(
    (
      token: number,
      playerX: number,
      playerY: number,
      shuttleX: number,
      shuttleY: number,
      opponentX: number,
      opponentY: number,
      hitHeight: 1 | 2
    ) => {
      const features = buildKinematicFeatures({
        player_x_m: opponentX,
        player_y_m: opponentY,
        landing_x_m: shuttleX,
        landing_y_m: shuttleY,
        opponent_y_m: playerY,
        hit_height: hitHeight,
      });

      void predictorRef.current
        .classifyKinematic(features)
        .then((res) => {
          if (sessionTokenRef.current !== token) return;
          const stroke = resolveStrokeOption(res.predictedClass);
          setHitCount((c) => c + 1);
          setLastDetectedStroke(stroke);
          setPlayerPos({ xM: playerX, yM: playerY });
          setOpponentPos({ xM: opponentX, yM: opponentY });
          onRadarUpdateRef.current({
            playerX,
            playerY,
            shuttleX,
            shuttleY,
            opponentX,
            opponentY,
            incomingStrokeCode: stroke.code,
          });
        })
        .catch(() => {
          // Non-fatal: keep perception loop alive if classifier rejects
        });
    },
    []
  );

  const setMode = useCallback((nextMode: PerceptionMode) => {
    modeRef.current = nextMode;
    lastDrillEmitMsRef.current = 0;
    lastDrillEmitPosRef.current = null;
    setModeState(nextMode);
    if (poseTrackerRef.current?.isInitialized()) {
      void poseTrackerRef.current.setMode(nextMode).catch(() => {
        // Ignore mode-switch re-init errors when model assets are absent
      });
    }
  }, []);

  const setDrillFeedStroke = useCallback((code: number) => {
    drillFeedStrokeRef.current = code;
    setDrillFeedStrokeState(code);
    const stroke = resolveStrokeOption(code);
    setLastDetectedStroke(stroke);
    if (modeRef.current === 'drill') {
      onRadarUpdateRef.current({
        playerX: playerPosRef.current.xM,
        playerY: playerPosRef.current.yM,
        incomingStrokeCode: code,
      });
    }
  }, []);

  const startDemo = useCallback(() => {
    cleanupResources();
    const token = sessionTokenRef.current;
    kalmanRef.current = new ShuttleKalmanTracker({
      processNoise: 4000,
      measurementNoise: 4,
    });
    hitDetectorRef.current.reset();

    setCameraStatus('demo');
    setErrorMessage(null);
    setHitCount(0);
    setFps(Math.round(1000 / DEMO_TICK_MS));

    let tickIndex = 0;
    let demoTimeMs = 0;

    demoTimerRef.current = setInterval(() => {
      if (sessionTokenRef.current !== token) return;

      const frame = DEMO_RALLY_FRAMES[tickIndex % DEMO_RALLY_FRAMES.length];
      tickIndex += 1;
      demoTimeMs += DEMO_TICK_MS;

      playerPosRef.current = { xM: frame.playerX, yM: frame.playerY };
      opponentPosRef.current = { xM: frame.opponentX, yM: frame.opponentY };
      setPlayerPos(playerPosRef.current);
      setOpponentPos(opponentPosRef.current);

      if (modeRef.current === 'drill') {
        if (tickIndex % 5 === 0) {
          setHitCount((c) => c + 1);
          const stroke = resolveStrokeOption(drillFeedStrokeRef.current);
          setLastDetectedStroke(stroke);
          onRadarUpdateRef.current({
            playerX: frame.playerX,
            playerY: frame.playerY,
            incomingStrokeCode: drillFeedStrokeRef.current,
          });
        }
        return;
      }

      const state = kalmanRef.current.step(
        { u: frame.u, v: frame.v, area: 16 },
        DEMO_TICK_MS / 1000
      );
      if (!state) return;

      const hitEvent = hitDetectorRef.current.evaluate(state, demoTimeMs);
      if (hitEvent) {
        const demoShuttleX = Number(
          ((frame.u / OFFSCREEN_WIDTH) * 5.18).toFixed(3)
        );
        const demoShuttleY = Number(
          ((frame.v / OFFSCREEN_HEIGHT) * 6.6).toFixed(3)
        );
        emitClassifiedHit(
          token,
          playerPosRef.current.xM,
          playerPosRef.current.yM,
          demoShuttleX,
          demoShuttleY,
          frame.opponentX,
          frame.opponentY,
          frame.hitHeight
        );
      }
    }, DEMO_TICK_MS);
  }, [cleanupResources, emitClassifiedHit]);

  const startCamera = useCallback(
    async (videoEl: HTMLVideoElement | null) => {
      cleanupResources();
      const token = sessionTokenRef.current;

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraStatus('unavailable');
        setErrorMessage(
          'Camera API (getUserMedia) is unavailable in this browser or context. Use Synthetic Rally Demo below.'
        );
        return;
      }

      setCameraStatus('requesting');
      setErrorMessage(null);

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 640 },
            height: { ideal: 360 },
          },
          audio: false,
        });
      } catch (err) {
        if (sessionTokenRef.current !== token) return;
        const name =
          err && typeof err === 'object' && 'name' in err
            ? String((err as { name: unknown }).name)
            : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraStatus('denied');
          setErrorMessage(
            'Camera permission was denied. Allow camera access or use Synthetic Rally Demo below.'
          );
        } else {
          setCameraStatus('unavailable');
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Camera hardware is unavailable. Use Synthetic Rally Demo below.'
          );
        }
        return;
      }

      if (sessionTokenRef.current !== token) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }

      streamRef.current = stream;
      videoElRef.current = videoEl;

      if (videoEl) {
        videoEl.srcObject = stream;
        try {
          await videoEl.play();
        } catch {
          // Ignore autoplay/jsdom play() rejections
        }
      }

      const tracker = new PoseTracker();
      poseTrackerRef.current = tracker;
      try {
        await tracker.init(modeRef.current);
      } catch {
        // Non-fatal: shuttle differencing can still operate if WASM/model assets are absent
      }

      if (sessionTokenRef.current !== token) {
        tracker.close();
        return;
      }

      kalmanRef.current.reset();
      hitDetectorRef.current.reset();
      setHitCount(0);
      setCameraStatus('active');

      const canvas =
        typeof document !== 'undefined' ? document.createElement('canvas') : null;
      if (canvas) {
        canvas.width = OFFSCREEN_WIDTH;
        canvas.height = OFFSCREEN_HEIGHT;
      }
      const ctx = canvas?.getContext('2d', { willReadFrequently: true }) ?? null;

      let prev2 = new Uint8Array(OFFSCREEN_WIDTH * OFFSCREEN_HEIGHT);
      let prev1 = new Uint8Array(OFFSCREEN_WIDTH * OFFSCREEN_HEIGHT);
      let curr = new Uint8Array(OFFSCREEN_WIDTH * OFFSCREEN_HEIGHT);
      let frameCount = 0;
      let lastFrameMs = performance.now();
      let fpsWindowStart = lastFrameMs;
      let fpsFrames = 0;

      const tick = (nowMs: number) => {
        if (sessionTokenRef.current !== token) return;

        const dtSec = Math.max((nowMs - lastFrameMs) / 1000, 1e-3);
        lastFrameMs = nowMs;
        fpsFrames += 1;
        if (nowMs - fpsWindowStart >= 1000) {
          setFps(Math.round((fpsFrames * 1000) / (nowMs - fpsWindowStart)));
          fpsWindowStart = nowMs;
          fpsFrames = 0;
        }

        const activeH = homographyRef.current;
        let nearPlayer: ExtractedPlayerKinematics | null = null;
        let farOpponent: ExtractedPlayerKinematics | null = null;

        if (videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
          if (activeH && tracker.isInitialized()) {
            const poses = tracker.detectForVideo(videoEl, nowMs, activeH);
            if (poses.length === 1) {
              nearPlayer = poses[0];
            } else if (poses.length >= 2) {
              const sorted = [...poses].sort((a, b) => a.yM - b.yM);
              nearPlayer = sorted[0];
              farOpponent = sorted[sorted.length - 1];
            }
          }

          if (nearPlayer) {
            playerPosRef.current = { xM: nearPlayer.xM, yM: nearPlayer.yM };
            setPlayerPos(playerPosRef.current);
          }
          if (farOpponent) {
            opponentPosRef.current = { xM: farOpponent.xM, yM: farOpponent.yM };
            setOpponentPos(opponentPosRef.current);
          }

          if (modeRef.current === 'live' && ctx) {
            ctx.drawImage(videoEl, 0, 0, OFFSCREEN_WIDTH, OFFSCREEN_HEIGHT);
            const imgData = ctx.getImageData(
              0,
              0,
              OFFSCREEN_WIDTH,
              OFFSCREEN_HEIGHT
            );
            const tmp = prev2;
            prev2 = prev1;
            prev1 = curr;
            curr = tmp;
            rgbaToLuma(imgData.data, curr);
            frameCount += 1;

            if (frameCount >= 3) {
              const candidate = detectShuttleCandidate(
                prev2,
                prev1,
                curr,
                OFFSCREEN_WIDTH,
                OFFSCREEN_HEIGHT
              );
              const shuttleState = kalmanRef.current.step(candidate, dtSec);
              if (shuttleState) {
                const scaleX = OFFSCREEN_WIDTH / videoEl.videoWidth;
                const scaleY = OFFSCREEN_HEIGHT / videoEl.videoHeight;
                const wristPts: Array<{ u: number; v: number }> = [];
                for (const pose of [nearPlayer, farOpponent]) {
                  if (!pose) continue;
                  for (const w of pose.wristsPx) {
                    wristPts.push({ u: w.u * scaleX, v: w.v * scaleY });
                  }
                }

                const hitEvent = hitDetectorRef.current.evaluate(
                  shuttleState,
                  nowMs,
                  wristPts
                );
                if (hitEvent) {
                  let landingX = playerPosRef.current.xM;
                  let landingY = playerPosRef.current.yM;
                  if (activeH) {
                    try {
                      const projected = pixelToCourtMeters(
                        activeH,
                        hitEvent.u / scaleX,
                        hitEvent.v / scaleY
                      );
                      landingX = projected.xM;
                      landingY = projected.yM;
                    } catch {
                      // Keep player position fallback on projection singularity
                    }
                  }
                  emitClassifiedHit(
                    token,
                    playerPosRef.current.xM,
                    playerPosRef.current.yM,
                    landingX,
                    landingY,
                    opponentPosRef.current.xM,
                    opponentPosRef.current.yM,
                    farOpponent?.hitHeight ?? 1
                  );
                }
              }
            }
          } else if (modeRef.current === 'drill' && nearPlayer) {
            if (
              shouldEmitDrillPose(
                nowMs,
                lastDrillEmitMsRef.current,
                nearPlayer,
                lastDrillEmitPosRef.current
              )
            ) {
              lastDrillEmitMsRef.current = nowMs;
              lastDrillEmitPosRef.current = {
                xM: nearPlayer.xM,
                yM: nearPlayer.yM,
              };
              onRadarUpdateRef.current({
                playerX: nearPlayer.xM,
                playerY: nearPlayer.yM,
                incomingStrokeCode: drillFeedStrokeRef.current,
              });
            }
          }
        }

        if (typeof requestAnimationFrame === 'function') {
          rafIdRef.current = requestAnimationFrame(tick);
        }
      };

      if (typeof requestAnimationFrame === 'function') {
        rafIdRef.current = requestAnimationFrame(tick);
      }
    },
    [cleanupResources, emitClassifiedHit]
  );

  return {
    mode,
    cameraStatus,
    errorMessage,
    playerPos,
    opponentPos,
    lastDetectedStroke,
    hitCount,
    fps,
    drillFeedStroke,
    setMode,
    setDrillFeedStroke,
    startCamera,
    startDemo,
    stop,
  };
}
