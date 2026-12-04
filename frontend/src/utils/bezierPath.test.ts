import { describe, expect, it } from 'vitest';
import {
  buildIncomingTrajectory,
  buildTrajectoryPath,
  computeReturnPillLayouts,
  estimateSvgPillWidth,
  getConfidenceColor,
  type ReturnPillInput,
} from './bezierPath';

describe('bezierPath', () => {
  describe('getConfidenceColor', () => {
    it('returns green for win probabilities >= 0.6', () => {
      expect(getConfidenceColor(0.6)).toBe('#22C55E');
      expect(getConfidenceColor(0.72)).toBe('#22C55E');
      expect(getConfidenceColor(1)).toBe('#22C55E');
    });

    it('returns amber for win probabilities in [0.45, 0.6)', () => {
      expect(getConfidenceColor(0.45)).toBe('#F59E0B');
      expect(getConfidenceColor(0.54)).toBe('#F59E0B');
      expect(getConfidenceColor(0.599)).toBe('#F59E0B');
    });

    it('returns orange for win probabilities < 0.45 or non-finite values', () => {
      expect(getConfidenceColor(0.44)).toBe('#F97316');
      expect(getConfidenceColor(0)).toBe('#F97316');
      expect(getConfidenceColor(-0.2)).toBe('#F97316');
      expect(getConfidenceColor(Number.NaN)).toBe('#F97316');
      expect(getConfidenceColor(Number.POSITIVE_INFINITY)).toBe('#F97316');
    });
  });

  describe('buildTrajectoryPath', () => {
    it('generates distinct quadratic Bezier curves across ranks 1..3', () => {
      const r1 = buildTrajectoryPath(250, 900, 120, 200, 1);
      const r2 = buildTrajectoryPath(250, 900, 120, 200, 2);
      const r3 = buildTrajectoryPath(250, 900, 120, 200, 3);
      expect(r1).toMatch(/^M .+ Q .+ .+$/);
      expect(r1).not.toBe(r2);
      expect(r2).not.toBe(r3);
    });
  });

  describe('buildIncomingTrajectory', () => {
    it('trims standard cross-court shot endpoints by 34 and 30 SVG units and clamps midpoint', () => {
      const startX = 100;
      const startY = 200;
      const endX = 400;
      const endY = 1000;

      const geo = buildIncomingTrajectory(startX, startY, endX, endY);

      const startTrimDist = Math.hypot(
        geo.start.x - startX,
        geo.start.y - startY
      );
      const endTrimDist = Math.hypot(endX - geo.end.x, endY - geo.end.y);

      expect(startTrimDist).toBeCloseTo(34, 1);
      expect(endTrimDist).toBeCloseTo(30, 1);
      expect(geo.pathD.startsWith('M ')).toBe(true);
      expect(geo.pathD).toContain(' Q ');
      expect(geo.pathD).not.toContain('NaN');

      expect(geo.midpoint.x).toBeGreaterThanOrEqual(-70);
      expect(geo.midpoint.x).toBeLessThanOrEqual(588);
      expect(geo.midpoint.y).toBeGreaterThanOrEqual(-70);
      expect(geo.midpoint.y).toBeLessThanOrEqual(1410);
    });

    it('preserves direction and valid SVG path on short-distance chords (len < 72)', () => {
      const geo = buildIncomingTrajectory(250, 500, 250, 540); // len = 40

      expect(geo.end.y).toBeGreaterThan(geo.start.y);
      expect(geo.start.y).toBeGreaterThan(500);
      expect(geo.end.y).toBeLessThan(540);
      expect(geo.pathD).not.toContain('NaN');
      expect(Number.isFinite(geo.midpoint.x)).toBe(true);
      expect(Number.isFinite(geo.midpoint.y)).toBe(true);
    });

    it('handles zero-distance and non-finite inputs without producing NaN', () => {
      const zeroGeo = buildIncomingTrajectory(250, 600, 250, 600);
      expect(zeroGeo.pathD).not.toContain('NaN');
      expect(Number.isFinite(zeroGeo.midpoint.x)).toBe(true);
      expect(Number.isFinite(zeroGeo.midpoint.y)).toBe(true);

      const nanGeo = buildIncomingTrajectory(
        Number.NaN,
        Number.POSITIVE_INFINITY,
        -5000,
        5000
      );
      expect(nanGeo.pathD).not.toContain('NaN');
      expect(nanGeo.midpoint.x).toBeGreaterThanOrEqual(-70);
      expect(nanGeo.midpoint.x).toBeLessThanOrEqual(588);
      expect(nanGeo.midpoint.y).toBeGreaterThanOrEqual(-70);
      expect(nanGeo.midpoint.y).toBeLessThanOrEqual(1410);
    });
  });

  describe('estimateSvgPillWidth', () => {
    it('computes finite clamped width for Thai labels with combining marks', () => {
      const width = estimateSvgPillWidth('#1 หน้าเน็ต · 72%', 24, 30);
      expect(Number.isFinite(width)).toBe(true);
      expect(width).toBeGreaterThanOrEqual(120);
      expect(width).toBeLessThanOrEqual(320);
    });

    it('clamps very short and very long labels to [120, 320]', () => {
      expect(estimateSvgPillWidth('#1', 21, 24)).toBe(120);
      expect(
        estimateSvgPillWidth(
          '#1 Extremely Long Grassroots Badminton Shot Name · 99%',
          24,
          30
        )
      ).toBe(320);
    });
  });

  describe('computeReturnPillLayouts', () => {
    it('flips pill below landing point when near top baseline (targetY < 60)', () => {
      const [layout] = computeReturnPillLayouts([
        {
          rank: 1,
          targetX: 259,
          targetY: 20,
          label: '#1 Clear · 72%',
          isActive: true,
        },
      ]);

      expect(layout.centerY).toBeGreaterThan(20);
      expect(layout.height).toBe(44);
    });

    it('clamps extreme left and right edge landings inside SVG viewBox bounds', () => {
      const layouts = computeReturnPillLayouts([
        {
          rank: 1,
          targetX: -50,
          targetY: 300,
          label: '#1 Smash · 74%',
          isActive: true,
        },
        {
          rank: 2,
          targetX: 560,
          targetY: 500,
          label: '#2 Drop · 61%',
          isActive: false,
        },
      ]);

      for (const pill of layouts) {
        expect(pill.x).toBeGreaterThanOrEqual(-86);
        expect(pill.x + pill.width).toBeLessThanOrEqual(604);
        expect(pill.y).toBeGreaterThanOrEqual(-84);
        expect(pill.y + pill.height).toBeLessThanOrEqual(1424);
      }
    });

    it('separates co-located pills without overlap while keeping active pill priority', () => {
      const items: ReturnPillInput[] = [
        {
          rank: 1,
          targetX: 259,
          targetY: 400,
          label: '#1 Smash · 72%',
          isActive: false,
        },
        {
          rank: 2,
          targetX: 262,
          targetY: 402,
          label: '#2 Drop · 61%',
          isActive: true,
        },
        {
          rank: 3,
          targetX: 256,
          targetY: 398,
          label: '#3 Clear · 54%',
          isActive: false,
        },
      ];

      const layouts = computeReturnPillLayouts(items);
      expect(layouts).toHaveLength(3);

      // Active pill (rank 2) stays at its priority anchor (402 - 44 = 358)
      const activePill = layouts.find((p) => p.rank === 2)!;
      expect(activePill.centerY).toBeCloseTo(358, 0);

      // All 3 stay strictly within viewBox bounds
      for (const pill of layouts) {
        expect(pill.x).toBeGreaterThanOrEqual(-86);
        expect(pill.x + pill.width).toBeLessThanOrEqual(604);
        expect(pill.y).toBeGreaterThanOrEqual(-84);
        expect(pill.y + pill.height).toBeLessThanOrEqual(1424);
      }

      // No two pills overlap in bounding boxes
      for (let i = 0; i < layouts.length; i += 1) {
        for (let j = i + 1; j < layouts.length; j += 1) {
          const a = layouts[i];
          const b = layouts[j];
          const horizOverlap = a.x < b.x + b.width && b.x < a.x + a.width;
          if (horizOverlap) {
            expect(Math.abs(a.centerY - b.centerY)).toBeGreaterThanOrEqual(40);
          }
        }
      }
    });

    it('handles Thai pill labels and non-finite coordinates safely', () => {
      const layouts = computeReturnPillLayouts([
        {
          rank: 1,
          targetX: 259,
          targetY: 350,
          label: '#1 หน้าเน็ต · 72%',
          isActive: true,
        },
        {
          rank: 2,
          targetX: Number.NaN,
          targetY: Number.POSITIVE_INFINITY,
          label: '#2 หยอด · 61%',
          isActive: false,
        },
      ]);

      expect(layouts[0].width).toBeGreaterThanOrEqual(120);
      expect(layouts[0].width).toBeLessThanOrEqual(320);

      for (const pill of layouts) {
        expect(Number.isFinite(pill.x)).toBe(true);
        expect(Number.isFinite(pill.y)).toBe(true);
        expect(pill.x).toBeGreaterThanOrEqual(-86);
        expect(pill.x + pill.width).toBeLessThanOrEqual(604);
        expect(pill.y).toBeGreaterThanOrEqual(-84);
        expect(pill.y + pill.height).toBeLessThanOrEqual(1424);
      }
    });
  });
});
