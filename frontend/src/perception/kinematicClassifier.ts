import { COURT } from '../utils/courtGeometry';

export const KINEMATIC_FEATURE_COUNT = 8;

export interface KinematicTrajectoryInput {
  player_x_m: number;
  player_y_m: number;
  landing_x_m: number;
  landing_y_m: number;
  opponent_y_m: number;
  /** 1 = overhead, 2 = underhand/net (defaults to 2) */
  hit_height?: number;
}

export interface KinematicClassificationResult {
  probabilities: number[];
  predictedClass: number;
  latencyMs: number;
}

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Build the 8 domain-invariant float32 kinematic features matching
 * `KinematicShotClassifier.prepare_features` in `src/models/kinematic.py`.
 */
export function buildKinematicFeatures(
  input: KinematicTrajectoryInput
): Float32Array {
  const playerX = finiteOr(input.player_x_m, COURT.widthM / 2);
  const playerY = finiteOr(input.player_y_m, 3.35);
  const landingX = finiteOr(input.landing_x_m, COURT.widthM / 2);
  const landingY = finiteOr(input.landing_y_m, 10.05);
  const opponentY = finiteOr(input.opponent_y_m, 10.05);
  const hitHeight = finiteOr(input.hit_height, 2);

  const flightDxM = clamp(landingX - playerX, -6.5, 6.5);
  const flightDyM = clamp(Math.abs(landingY - playerY), 0.0, 14.0);
  const isOverhead = hitHeight === 1 ? 1.0 : 0.0;
  const isNearNet = Math.abs(COURT.netYM - playerY) <= 1.98 ? 1.0 : 0.0;
  const oppDepthYM = clamp(Math.abs(opponentY - COURT.netYM), 0.0, COURT.netYM);

  const flightDist = Math.hypot(flightDxM, flightDyM);
  const d = clamp(flightDist, 0.5, 14.0);
  const releaseZ = isOverhead > 0.5 ? 2.4 : 1.05;

  const rawAngle =
    isOverhead > 0.5
      ? Math.atan2(0.08 * d - 0.35 * releaseZ, Math.max(0.5 * d, 1.0))
      : Math.atan2(1.55 - releaseZ + 0.14 * d, Math.max(0.5 * d, 0.8));
  const launchAngleRad = clamp(rawAngle, -0.6, 1.3);

  const apexM = Math.max(
    releaseZ,
    releaseZ +
      0.22 * d * Math.max(Math.sin(launchAngleRad), 0.0) +
      0.15 * (1.0 - isOverhead) * Math.min(d / 6.0, 1.5)
  );
  const verticalApexNorm = clamp(apexM / 6.0, 0.0, 1.0);
  const initialSpeedMps = clamp(
    10.0 + 3.2 * d + 12.0 * isOverhead * (1.0 - isNearNet),
    5.0,
    75.0
  );

  const out = new Float32Array(KINEMATIC_FEATURE_COUNT);
  out[0] = launchAngleRad;
  out[1] = verticalApexNorm;
  out[2] = initialSpeedMps;
  out[3] = flightDxM;
  out[4] = flightDyM;
  out[5] = oppDepthYM;
  out[6] = isOverhead;
  out[7] = isNearNet;

  for (let i = 0; i < KINEMATIC_FEATURE_COUNT; i++) {
    if (!Number.isFinite(out[i])) {
      out[i] = 0.0;
    }
  }
  return out;
}
