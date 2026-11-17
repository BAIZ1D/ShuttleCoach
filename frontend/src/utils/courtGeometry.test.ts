import { describe, expect, it } from 'vitest';
import {
  COURT,
  ENVELOPE,
  LEGAL_BOUNDS,
  VIEWBOX,
  clampToEnvelope,
  clampToHalfCourt,
  discretizeZone,
  metersToSvg,
  snapToLegalCourt,
  svgToMeters,
} from './courtGeometry';

describe('courtGeometry', () => {
  it('exposes official BWF singles court and viewBox constants', () => {
    expect(VIEWBOX.string).toBe('-100 -100 718 1540');
    expect(COURT.widthM).toBe(5.18);
    expect(COURT.lengthM).toBe(13.4);
    expect(COURT.netYM).toBe(6.7);
    expect(ENVELOPE).toEqual({
      minX: -1.0,
      maxX: 6.18,
      minY: -1.0,
      maxY: 14.4,
    });
    expect(LEGAL_BOUNDS).toEqual({
      minX: 0.1,
      maxX: 5.08,
      minY: 6.8,
      maxY: 13.3,
    });
  });

  it('projects meters to SVG coordinates with inverted Y axis', () => {
    expect(metersToSvg(0, 13.4)).toEqual({ x: 0, y: 0 });
    expect(metersToSvg(5.18, 0)).toEqual({ x: 518, y: 1340 });
    expect(metersToSvg(2.59, 6.7)).toEqual({ x: 259, y: 670 });
    expect(metersToSvg(-1.0, 14.4)).toEqual({ x: -100, y: -100 });
  });

  it('round-trips client pointer coordinates via svgToMeters using xMidYMid meet', () => {
    // Container is 718x1540 at (0, 0) -> 1:1 scale with viewBox
    const rect = { left: 0, top: 0, width: 718, height: 1540 } as DOMRect;
    const center = svgToMeters(359, 770, rect);
    expect(center.xM).toBeCloseTo(2.59, 2);
    expect(center.yM).toBeCloseTo(6.7, 2);

    // Wide container (pillarboxed): 1436x1540 -> scale = 1, offsetX = 359
    const wideRect = { left: 10, top: 20, width: 1436, height: 1540 } as DOMRect;
    // Near-court T-point: xM=2.59 (svgX=259, +359 from viewBox minX=-100), yM=3.35 (svgY=1005, +1105 from minY=-100)
    const clientX = 10 + 359 + 359;
    const clientY = 20 + 1105;
    const nearT = svgToMeters(clientX, clientY, wideRect);
    expect(nearT.xM).toBeCloseTo(2.59, 2);
    expect(nearT.yM).toBeCloseTo(3.35, 2);
  });

  it('guards non-finite inputs in clampToEnvelope, metersToSvg, and svgToMeters', () => {
    expect(clampToEnvelope(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
      xM: 2.59,
      yM: 3.35,
    });
    expect(clampToEnvelope(-5, 20)).toEqual({ xM: -1.0, yM: 14.4 });

    const safeSvg = metersToSvg(Number.NaN, Number.NEGATIVE_INFINITY);
    expect(Number.isFinite(safeSvg.x)).toBe(true);
    expect(Number.isFinite(safeSvg.y)).toBe(true);

    const zeroRect = { left: 0, top: 0, width: 0, height: 0 } as DOMRect;
    expect(svgToMeters(Number.NaN, 100, zeroRect)).toEqual({
      xM: 2.59,
      yM: 3.35,
    });
  });

  it('enforces near-court and far-court half-court invariants', () => {
    expect(clampToHalfCourt(2.59, 9.0, 'near')).toEqual({
      xM: 2.59,
      yM: 6.6,
    });
    expect(clampToHalfCourt(2.59, -3.0, 'near')).toEqual({
      xM: 2.59,
      yM: -1.0,
    });
    expect(clampToHalfCourt(2.59, 2.0, 'far')).toEqual({
      xM: 2.59,
      yM: 6.8,
    });
    expect(clampToHalfCourt(2.59, 20.0, 'far')).toEqual({
      xM: 2.59,
      yM: 14.4,
    });
  });

  it('snaps landing coordinates to legal far-court bounds', () => {
    expect(snapToLegalCourt(-0.5, 5.0)).toEqual({ xM: 0.1, yM: 6.8 });
    expect(snapToLegalCourt(6.0, 14.0)).toEqual({ xM: 5.08, yM: 13.3 });
    expect(snapToLegalCourt(2.59, 10.05)).toEqual({ xM: 2.59, yM: 10.05 });
  });

  it('discretizes far-court landing zones 1-9 and returns 10 for near/out-of-bounds', () => {
    expect(discretizeZone(0.8, 7.5)).toBe(1);
    expect(discretizeZone(2.59, 7.5)).toBe(2);
    expect(discretizeZone(4.5, 7.5)).toBe(3);

    expect(discretizeZone(0.8, 10.0)).toBe(4);
    expect(discretizeZone(2.59, 10.0)).toBe(5);
    expect(discretizeZone(4.5, 10.0)).toBe(6);

    expect(discretizeZone(0.8, 12.5)).toBe(7);
    expect(discretizeZone(2.59, 12.5)).toBe(8);
    expect(discretizeZone(4.5, 12.5)).toBe(9);

    expect(discretizeZone(2.59, 3.35)).toBe(10);
    expect(discretizeZone(-0.2, 10.0)).toBe(10);
    expect(discretizeZone(Number.NaN, 10.0)).toBe(10);
  });
});
