import { describe, it, expect } from 'vitest';
import {
  detectShuttleCandidate,
  ShuttleKalmanTracker,
  HitInflectionDetector,
} from './shuttleTracker';

function makeFrame(width: number, height: number, fill = 30): Uint8Array {
  return new Uint8Array(width * height).fill(fill);
}

function drawBox(
  buf: Uint8Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  size: number,
  val: number
): void {
  for (let y = y0; y < y0 + size; y++) {
    if (y < 0 || y >= height) continue;
    for (let x = x0; x < x0 + size; x++) {
      if (x < 0 || x >= width) continue;
      buf[y * width + x] = val;
    }
  }
}

describe('detectShuttleCandidate', () => {
  it('detects a moving 4x4 bright blob across 3 frames', () => {
    const w = 64;
    const h = 64;
    const prev2 = makeFrame(w, h, 20);
    const prev1 = makeFrame(w, h, 20);
    const curr = makeFrame(w, h, 20);

    // Non-overlapping 4x4 bright blob moving right
    drawBox(prev2, w, h, 10, 20, 4, 220);
    drawBox(prev1, w, h, 18, 20, 4, 220);
    drawBox(curr, w, h, 26, 20, 4, 220);

    const candidate = detectShuttleCandidate(prev2, prev1, curr, w, h);
    expect(candidate).not.toBeNull();
    expect(candidate!.area).toBe(16);
    expect(candidate!.u).toBeCloseTo(19.5, 5);
    expect(candidate!.v).toBeCloseTo(21.5, 5);
  });

  it('ignores static background and single-frame flicker', () => {
    const w = 64;
    const h = 64;
    const prev2 = makeFrame(w, h, 20);
    const prev1 = makeFrame(w, h, 20);
    const curr = makeFrame(w, h, 20);

    // Static bright object across all 3 frames
    drawBox(prev2, w, h, 5, 5, 4, 200);
    drawBox(prev1, w, h, 5, 5, 4, 200);
    drawBox(curr, w, h, 5, 5, 4, 200);

    expect(detectShuttleCandidate(prev2, prev1, curr, w, h)).toBeNull();

    // Single-frame flicker only in curr
    drawBox(curr, w, h, 40, 40, 4, 230);
    expect(detectShuttleCandidate(prev2, prev1, curr, w, h)).toBeNull();
  });

  it('respects ROI bounds and rejects invalid dimensions or short buffers', () => {
    const w = 64;
    const h = 64;
    const prev2 = makeFrame(w, h, 20);
    const prev1 = makeFrame(w, h, 20);
    const curr = makeFrame(w, h, 20);

    drawBox(prev2, w, h, 10, 10, 4, 220);
    drawBox(prev1, w, h, 16, 10, 4, 220);
    drawBox(curr, w, h, 22, 10, 4, 220);

    // ROI excludes y=10..13
    const outside = detectShuttleCandidate(prev2, prev1, curr, w, h, {
      roi: { minU: 0, maxU: 64, minV: 30, maxV: 60 },
    });
    expect(outside).toBeNull();

    // ROI includes it
    const inside = detectShuttleCandidate(prev2, prev1, curr, w, h, {
      roi: { minU: 10, maxU: 30, minV: 8, maxV: 20 },
    });
    expect(inside).not.toBeNull();

    // Invalid dimensions / short buffers
    expect(detectShuttleCandidate(prev2, prev1, curr, 0, 64)).toBeNull();
    expect(detectShuttleCandidate(new Uint8Array(10), prev1, curr, w, h)).toBeNull();
  });
});

describe('ShuttleKalmanTracker', () => {
  it('tracks linear/parabolic flight and rejects NaN inputs', () => {
    const tracker = new ShuttleKalmanTracker({ maxCoastFrames: 4 });
    const dt = 1 / 30;

    let state = null;
    for (let i = 0; i < 10; i++) {
      const u = 100 + i * 10;
      const v = 200 - i * 8 + 0.5 * i * i;
      state = tracker.step({ u, v, area: 12 }, dt);
    }

    expect(state).not.toBeNull();
    expect(state!.initialized).toBe(true);
    expect(state!.vu).toBeGreaterThan(100);
    expect(Number.isFinite(state!.u)).toBe(true);
    expect(Number.isFinite(state!.v)).toBe(true);

    // NaN update should be ignored without corrupting state
    tracker.update(Number.NaN, 150);
    const afterNan = tracker.getState();
    expect(Number.isFinite(afterNan.u)).toBe(true);
    expect(Number.isFinite(afterNan.v)).toBe(true);
  });

  it('coasts across 2 missing frames and resets after maxCoastFrames', () => {
    const tracker = new ShuttleKalmanTracker({ maxCoastFrames: 3 });
    const dt = 1 / 30;

    tracker.step({ u: 50, v: 50, area: 10 }, dt);
    tracker.step({ u: 60, v: 55, area: 10 }, dt);
    const beforeCoast = tracker.step({ u: 70, v: 60, area: 10 }, dt)!;

    // 2 missing frames -> still coasting
    const coast1 = tracker.step(null, dt);
    expect(coast1).not.toBeNull();
    expect(coast1!.coastFrames).toBe(1);
    expect(coast1!.u).toBeGreaterThan(beforeCoast.u);

    const coast2 = tracker.step(null, dt);
    expect(coast2).not.toBeNull();
    expect(coast2!.coastFrames).toBe(2);

    const coast3 = tracker.step(null, dt);
    expect(coast3).not.toBeNull();
    expect(coast3!.coastFrames).toBe(3);

    // 4th missing frame exceeds maxCoastFrames=3 -> resets
    const expired = tracker.step(null, dt);
    expect(expired).toBeNull();
    expect(tracker.getState().initialized).toBe(false);
  });
});

describe('HitInflectionDetector', () => {
  it('triggers on vy sign reversal and suppresses duplicates inside 400ms cooldown', () => {
    const detector = new HitInflectionDetector({
      refractoryMs: 400,
      minVerticalSpeedPxPerSec: 60,
    });

    // Moving downward (+vv)
    const e1 = detector.evaluate(
      { u: 120, v: 100, vu: 20, vv: 120, initialized: true, coastFrames: 0 },
      1000
    );
    expect(e1).toBeNull();

    // Reverses upward (-vv) -> should trigger
    const e2 = detector.evaluate(
      { u: 122, v: 102, vu: 25, vv: -140, initialized: true, coastFrames: 0 },
      1033
    );
    expect(e2).not.toBeNull();
    expect(e2!.reason).toBe('vy_reversal');
    expect(e2!.timestampMs).toBe(1033);

    // Another reversal 150ms later -> suppressed by 400ms refractory cooldown
    const e3 = detector.evaluate(
      { u: 130, v: 90, vu: 25, vv: 110, initialized: true, coastFrames: 0 },
      1183
    );
    expect(e3).toBeNull();

    // After 400ms cooldown expires -> triggers again on reversal
    const e4 = detector.evaluate(
      { u: 140, v: 95, vu: 25, vv: -130, initialized: true, coastFrames: 0 },
      1450
    );
    expect(e4).not.toBeNull();
    expect(e4!.reason).toBe('vy_reversal');
  });

  it('triggers on wrist proximity and enforces cooldown', () => {
    const detector = new HitInflectionDetector({
      refractoryMs: 400,
      wristProximityPx: 48,
    });

    const wrists = [{ u: 200, v: 150 }];

    // Far from wrist
    expect(
      detector.evaluate(
        { u: 50, v: 50, vu: 100, vv: -40, initialized: true, coastFrames: 0 },
        500,
        wrists
      )
    ).toBeNull();

    // Within 48px of wrist
    const hit = detector.evaluate(
      { u: 215, v: 165, vu: -80, vv: -40, initialized: true, coastFrames: 0 },
      600,
      wrists
    );
    expect(hit).not.toBeNull();
    expect(hit!.reason).toBe('wrist_proximity');

    // Still near wrist 100ms later -> suppressed
    expect(
      detector.evaluate(
        { u: 210, v: 160, vu: -80, vv: -40, initialized: true, coastFrames: 0 },
        700,
        wrists
      )
    ).toBeNull();
  });
});
