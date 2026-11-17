export interface ShuttleCandidate {
  u: number;
  v: number;
  area: number;
}

export interface ShuttleState {
  u: number;
  v: number;
  vu: number;
  vv: number;
  initialized: boolean;
  coastFrames: number;
}

export interface RoiBounds {
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

export interface HitInflectionEvent {
  timestampMs: number;
  u: number;
  v: number;
  vu: number;
  vv: number;
  reason: 'vy_reversal' | 'wrist_proximity';
}

export interface ShuttleDetectionOptions {
  threshold?: number;
  minArea?: number;
  maxArea?: number;
  roi?: RoiBounds;
}

/**
 * 3-frame temporal differencing over grayscale luma buffers.
 * Requires both |curr - prev1| > threshold and |prev1 - prev2| > threshold
 * inside the clamped ROI to reject static background and single-frame flicker.
 */
export function detectShuttleCandidate(
  prev2: Uint8Array,
  prev1: Uint8Array,
  curr: Uint8Array,
  width: number,
  height: number,
  options?: ShuttleDetectionOptions
): ShuttleCandidate | null {
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return null;
  }
  const w = Math.floor(width);
  const h = Math.floor(height);
  if (w <= 0 || h <= 0) {
    return null;
  }

  const expectedLen = w * h;
  if (
    !prev2 ||
    !prev1 ||
    !curr ||
    prev2.length < expectedLen ||
    prev1.length < expectedLen ||
    curr.length < expectedLen
  ) {
    return null;
  }

  const rawThreshold = options?.threshold ?? 22;
  const threshold =
    Number.isFinite(rawThreshold) && rawThreshold >= 0 ? rawThreshold : 22;
  const rawMinArea = options?.minArea ?? 3;
  const minArea =
    Number.isFinite(rawMinArea) && rawMinArea >= 1 ? rawMinArea : 3;
  const rawMaxArea = options?.maxArea ?? 450;
  const maxArea =
    Number.isFinite(rawMaxArea) && rawMaxArea >= minArea ? rawMaxArea : 450;

  let minU = 0;
  let maxU = w;
  let minV = 0;
  let maxV = h;

  if (options?.roi) {
    const { roi } = options;
    if (
      !Number.isFinite(roi.minU) ||
      !Number.isFinite(roi.maxU) ||
      !Number.isFinite(roi.minV) ||
      !Number.isFinite(roi.maxV)
    ) {
      return null;
    }
    minU = Math.max(0, Math.min(w, Math.floor(roi.minU)));
    maxU = Math.max(0, Math.min(w, Math.ceil(roi.maxU)));
    minV = Math.max(0, Math.min(h, Math.floor(roi.minV)));
    maxV = Math.max(0, Math.min(h, Math.ceil(roi.maxV)));
  }

  if (minU >= maxU || minV >= maxV) {
    return null;
  }

  let sumU = 0;
  let sumV = 0;
  let area = 0;

  for (let v = minV; v < maxV; v++) {
    const rowOffset = v * w;
    for (let u = minU; u < maxU; u++) {
      const idx = rowOffset + u;
      const dCurr = Math.abs(curr[idx] - prev1[idx]);
      if (dCurr <= threshold) continue;
      const dPrev = Math.abs(prev1[idx] - prev2[idx]);
      if (dPrev <= threshold) continue;
      sumU += u;
      sumV += v;
      area++;
    }
  }

  if (area < minArea || area > maxArea) {
    return null;
  }

  const centroidU = sumU / area;
  const centroidV = sumV / area;
  if (!Number.isFinite(centroidU) || !Number.isFinite(centroidV)) {
    return null;
  }

  return {
    u: centroidU,
    v: centroidV,
    area,
  };
}

export interface ShuttleKalmanOptions {
  /** Process acceleration variance q (px^2 / s^4). */
  processNoise?: number;
  /** Measurement position variance r (px^2). */
  measurementNoise?: number;
  /** Maximum consecutive missed frames to coast before resetting. */
  maxCoastFrames?: number;
}

/**
 * 4-state 2D constant-velocity Kalman filter: [u, v, vu, vv].
 */
export class ShuttleKalmanTracker {
  private readonly q: number;
  private readonly r: number;
  private readonly maxCoastFrames: number;

  private u = 0;
  private v = 0;
  private vu = 0;
  private vv = 0;
  private initialized = false;
  private coastFrames = 0;

  // 4x4 row-major covariance matrix P
  private readonly p = new Float64Array(16);

  constructor(options?: ShuttleKalmanOptions) {
    const q = options?.processNoise ?? 800;
    const r = options?.measurementNoise ?? 16;
    const maxCoast = options?.maxCoastFrames ?? 4;

    this.q = Number.isFinite(q) && q > 0 ? q : 800;
    this.r = Number.isFinite(r) && r > 0 ? r : 16;
    this.maxCoastFrames =
      Number.isFinite(maxCoast) && maxCoast >= 0 ? Math.floor(maxCoast) : 4;
    this.resetCovariance();
  }

  private resetCovariance(): void {
    this.p.fill(0);
    this.p[0] = this.r;
    this.p[5] = this.r;
    this.p[10] = 1000;
    this.p[15] = 1000;
  }

  private isFiniteState(): boolean {
    if (
      !Number.isFinite(this.u) ||
      !Number.isFinite(this.v) ||
      !Number.isFinite(this.vu) ||
      !Number.isFinite(this.vv)
    ) {
      return false;
    }
    for (let i = 0; i < 16; i++) {
      if (!Number.isFinite(this.p[i])) {
        return false;
      }
    }
    return true;
  }

  predict(dtSec: number): void {
    if (!this.initialized || !Number.isFinite(dtSec)) {
      return;
    }
    const dt = Math.min(Math.max(dtSec, 1e-3), 0.25);

    this.u += this.vu * dt;
    this.v += this.vv * dt;

    // P' = F * P * F^T + Q for decoupled u/vu (0,2) and v/vv (1,3) blocks
    const dt2 = dt * dt;
    const dt3 = dt2 * dt;
    const dt4 = dt2 * dt2;
    const qPos = 0.25 * dt4 * this.q + 1e-4;
    const qCross = 0.5 * dt3 * this.q;
    const qVel = dt2 * this.q + 1e-4;

    const p = this.p;
    // Compute F * P first into temporary rows, then * F^T
    const fp00 = p[0] + dt * p[8];
    const fp01 = p[1] + dt * p[9];
    const fp02 = p[2] + dt * p[10];
    const fp03 = p[3] + dt * p[11];

    const fp10 = p[4] + dt * p[12];
    const fp11 = p[5] + dt * p[13];
    const fp12 = p[6] + dt * p[14];
    const fp13 = p[7] + dt * p[15];

    const fp20 = p[8];
    const fp21 = p[9];
    const fp22 = p[10];
    const fp23 = p[11];

    const fp30 = p[12];
    const fp31 = p[13];
    const fp32 = p[14];
    const fp33 = p[15];

    p[0] = fp00 + dt * fp02 + qPos;
    p[1] = fp01 + dt * fp03;
    p[2] = fp02 + qCross;
    p[3] = fp03;

    p[4] = fp10 + dt * fp12;
    p[5] = fp11 + dt * fp13 + qPos;
    p[6] = fp12;
    p[7] = fp13 + qCross;

    p[8] = fp20 + dt * fp22 + qCross;
    p[9] = fp21 + dt * fp23;
    p[10] = fp22 + qVel;
    p[11] = fp23;

    p[12] = fp30 + dt * fp32;
    p[13] = fp31 + dt * fp33 + qCross;
    p[14] = fp32;
    p[15] = fp33 + qVel;

    if (!this.isFiniteState()) {
      this.reset();
    }
  }

  update(u: number, v: number): void {
    if (!Number.isFinite(u) || !Number.isFinite(v)) {
      return;
    }

    if (!this.initialized) {
      this.u = u;
      this.v = v;
      this.vu = 0;
      this.vv = 0;
      this.initialized = true;
      this.coastFrames = 0;
      this.resetCovariance();
      return;
    }

    const p = this.p;
    const yu = u - this.u;
    const yv = v - this.v;

    // Innovation covariance S = H * P * H^T + R (2x2)
    const s00 = p[0] + this.r;
    const s01 = p[1];
    const s10 = p[4];
    const s11 = p[5] + this.r;

    const det = s00 * s11 - s01 * s10;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-9) {
      this.reset();
      return;
    }

    const invDet = 1 / det;
    const invS00 = s11 * invDet;
    const invS01 = -s01 * invDet;
    const invS10 = -s10 * invDet;
    const invS11 = s00 * invDet;

    // Kalman gain K = P * H^T * S^-1 (4x2)
    const k00 = p[0] * invS00 + p[1] * invS10;
    const k01 = p[0] * invS01 + p[1] * invS11;
    const k10 = p[4] * invS00 + p[5] * invS10;
    const k11 = p[4] * invS01 + p[5] * invS11;
    const k20 = p[8] * invS00 + p[9] * invS10;
    const k21 = p[8] * invS01 + p[9] * invS11;
    const k30 = p[12] * invS00 + p[13] * invS10;
    const k31 = p[12] * invS01 + p[13] * invS11;

    this.u += k00 * yu + k01 * yv;
    this.v += k10 * yu + k11 * yv;
    this.vu += k20 * yu + k21 * yv;
    this.vv += k30 * yu + k31 * yv;

    // P = (I - K * H) * P
    const oldP = new Float64Array(p);
    const ks = [
      [k00, k01],
      [k10, k11],
      [k20, k21],
      [k30, k31],
    ];
    for (let i = 0; i < 4; i++) {
      const ki0 = ks[i][0];
      const ki1 = ks[i][1];
      for (let j = 0; j < 4; j++) {
        p[i * 4 + j] = oldP[i * 4 + j] - ki0 * oldP[j] - ki1 * oldP[4 + j];
      }
    }

    this.coastFrames = 0;

    if (!this.isFiniteState()) {
      this.reset();
    }
  }

  step(candidate: ShuttleCandidate | null, dtSec: number): ShuttleState | null {
    const validCandidate =
      candidate !== null &&
      Number.isFinite(candidate.u) &&
      Number.isFinite(candidate.v);

    if (validCandidate && candidate) {
      if (this.initialized) {
        this.predict(dtSec);
      }
      this.update(candidate.u, candidate.v);
      return this.initialized ? this.getState() : null;
    }

    if (!this.initialized) {
      return null;
    }

    this.coastFrames += 1;
    if (this.coastFrames > this.maxCoastFrames) {
      this.reset();
      return null;
    }

    this.predict(dtSec);
    return this.initialized ? this.getState() : null;
  }

  getState(): ShuttleState {
    return {
      u: this.u,
      v: this.v,
      vu: this.vu,
      vv: this.vv,
      initialized: this.initialized,
      coastFrames: this.coastFrames,
    };
  }

  reset(): void {
    this.u = 0;
    this.v = 0;
    this.vu = 0;
    this.vv = 0;
    this.initialized = false;
    this.coastFrames = 0;
    this.resetCovariance();
  }
}

export interface HitInflectionOptions {
  /** Refractory cooldown in milliseconds (default 400ms per D-04). */
  refractoryMs?: number;
  /** Minimum vertical speed (px/s) for vy sign-reversal trigger (default 60). */
  minVerticalSpeedPxPerSec?: number;
  /** Maximum pixel distance to a tracked wrist for proximity trigger (default 48). */
  wristProximityPx?: number;
}

export class HitInflectionDetector {
  private readonly refractoryMs: number;
  private readonly minVerticalSpeedPxPerSec: number;
  private readonly wristProximityPx: number;

  private prevVv: number | null = null;
  private lastTriggerMs = -Infinity;
  private lastTriggerU: number | null = null;
  private lastTriggerV: number | null = null;

  constructor(options?: HitInflectionOptions) {
    const refractory = options?.refractoryMs ?? 400;
    const minSpeed = options?.minVerticalSpeedPxPerSec ?? 60;
    const prox = options?.wristProximityPx ?? 48;

    this.refractoryMs =
      Number.isFinite(refractory) && refractory >= 0 ? refractory : 400;
    this.minVerticalSpeedPxPerSec =
      Number.isFinite(minSpeed) && minSpeed >= 0 ? minSpeed : 60;
    this.wristProximityPx = Number.isFinite(prox) && prox >= 0 ? prox : 48;
  }

  evaluate(
    state: ShuttleState,
    timestampMs: number,
    wristPoints?: ReadonlyArray<{ u: number; v: number }>
  ): HitInflectionEvent | null {
    if (
      !state.initialized ||
      !Number.isFinite(timestampMs) ||
      !Number.isFinite(state.u) ||
      !Number.isFinite(state.v) ||
      !Number.isFinite(state.vu) ||
      !Number.isFinite(state.vv)
    ) {
      return null;
    }

    const inCooldown = timestampMs - this.lastTriggerMs < this.refractoryMs;
    const previousVv = this.prevVv;
    this.prevVv = state.vv;

    if (inCooldown) {
      return null;
    }

    if (previousVv !== null && Number.isFinite(previousVv)) {
      const signReversed =
        (previousVv > 0 && state.vv < 0) || (previousVv < 0 && state.vv > 0);
      const fastEnough =
        Math.max(Math.abs(previousVv), Math.abs(state.vv)) >=
        this.minVerticalSpeedPxPerSec;

      if (signReversed && fastEnough) {
        this.lastTriggerMs = timestampMs;
        this.lastTriggerU = state.u;
        this.lastTriggerV = state.v;
        return {
          timestampMs,
          u: state.u,
          v: state.v,
          vu: state.vu,
          vv: state.vv,
          reason: 'vy_reversal',
        };
      }
    }

    if (wristPoints && wristPoints.length > 0) {
      const movedSinceLast =
        this.lastTriggerU === null ||
        this.lastTriggerV === null ||
        Math.hypot(state.u - this.lastTriggerU, state.v - this.lastTriggerV) >=
          4;

      if (movedSinceLast) {
        for (const wrist of wristPoints) {
          if (!Number.isFinite(wrist.u) || !Number.isFinite(wrist.v)) continue;
          const dist = Math.hypot(state.u - wrist.u, state.v - wrist.v);
          if (dist <= this.wristProximityPx) {
            this.lastTriggerMs = timestampMs;
            this.lastTriggerU = state.u;
            this.lastTriggerV = state.v;
            return {
              timestampMs,
              u: state.u,
              v: state.v,
              vu: state.vu,
              vv: state.vv,
              reason: 'wrist_proximity',
            };
          }
        }
      }
    }

    return null;
  }

  reset(): void {
    this.prevVv = null;
    this.lastTriggerMs = -Infinity;
    this.lastTriggerU = null;
    this.lastTriggerV = null;
  }
}
