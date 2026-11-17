import { beforeEach, describe, expect, it } from 'vitest';
import {
  BWF_SINGLES_CORNERS_M,
  HOMOGRAPHY_STORAGE_KEY,
  loadStoredHomography,
  pixelToCourtMeters,
  resetHomography,
  saveHomography,
  solveHomographyDLT,
  validateCalibrationQuad,
  type Point2D,
} from './homography';

/**
 * Apply an inverse homography (meters -> pixels) for synthetic perspective test generation.
 */
function projectMetersToPixels(
  M: readonly number[],
  xM: number,
  yM: number
): Point2D {
  const w = M[6] * xM + M[7] * yM + M[8];
  return {
    x: (M[0] * xM + M[1] * yM + M[2]) / w,
    y: (M[3] * xM + M[4] * yM + M[5]) / w,
  };
}

describe('homography (8x8 DLT solver)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('recovers a synthetic perspective-projected singles court within < 1e-3 m', () => {
    // Realistic camera-tilted homography from court meters -> 640x360 image pixels
    // Note: in image coords y increases downward, so far court (yM=13.4) has smaller pixel y.
    const metersToPixels = [
      52.0, 6.5, 165.0,
      1.2, -16.0, 295.0,
      0.002, 0.035, 1.0,
    ];

    const srcPixels = BWF_SINGLES_CORNERS_M.map((c) =>
      projectMetersToPixels(metersToPixels, c.x, c.y)
    );

    const result = solveHomographyDLT(srcPixels, BWF_SINGLES_CORNERS_M);
    expect(result.maxReprojectionErrorM).toBeLessThan(1e-3);

    // Verify all 4 corners
    for (let i = 0; i < 4; i++) {
      const projected = pixelToCourtMeters(
        result.matrix,
        srcPixels[i].x,
        srcPixels[i].y
      );
      expect(projected.xM).toBeCloseTo(BWF_SINGLES_CORNERS_M[i].x, 3);
      expect(projected.yM).toBeCloseTo(BWF_SINGLES_CORNERS_M[i].y, 3);
    }

    // Verify center T-point (2.59, 6.70)
    const centerPx = projectMetersToPixels(metersToPixels, 2.59, 6.7);
    const recoveredCenter = pixelToCourtMeters(
      result.matrix,
      centerPx.x,
      centerPx.y
    );
    expect(recoveredCenter.xM).toBeCloseTo(2.59, 3);
    expect(recoveredCenter.yM).toBeCloseTo(6.7, 3);
  });

  it('rejects collinear points and self-intersecting bowtie quads', () => {
    const collinear: Point2D[] = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 300, y: 100 },
      { x: 300, y: 250 },
    ];
    const colRes = validateCalibrationQuad(collinear);
    expect(colRes.valid).toBe(false);
    expect(() => solveHomographyDLT(collinear)).toThrow();

    // Bowtie (Far-Left, Near-Right, Far-Right, Near-Left)
    const bowtie: Point2D[] = [
      { x: 150, y: 60 },
      { x: 500, y: 300 },
      { x: 490, y: 60 },
      { x: 140, y: 300 },
    ];
    const bowRes = validateCalibrationQuad(bowtie);
    expect(bowRes.valid).toBe(false);
    if (!bowRes.valid) {
      expect(bowRes.reason).toMatch(/clockwise|crossing/i);
    }
    expect(() => solveHomographyDLT(bowtie)).toThrow();
  });

  it('rejects singular or duplicate corner points', () => {
    const duplicate: Point2D[] = [
      { x: 150, y: 60 },
      { x: 150, y: 60 },
      { x: 500, y: 300 },
      { x: 140, y: 300 },
    ];
    expect(validateCalibrationQuad(duplicate).valid).toBe(false);
    expect(() => solveHomographyDLT(duplicate)).toThrow();

    const fewerThanFour: Point2D[] = [
      { x: 100, y: 60 },
      { x: 400, y: 60 },
      { x: 450, y: 300 },
    ];
    expect(validateCalibrationQuad(fewerThanFour).valid).toBe(false);
  });

  it('persists, validates, and resets homography in localStorage', () => {
    const corners: Point2D[] = [
      { x: 180, y: 60 },
      { x: 460, y: 60 },
      { x: 540, y: 310 },
      { x: 100, y: 310 },
    ];
    const solved = solveHomographyDLT(corners);
    saveHomography(solved.matrix, corners, solved.maxReprojectionErrorM);

    const loaded = loadStoredHomography();
    expect(loaded).not.toBeNull();
    expect(loaded?.matrix).toHaveLength(9);
    expect(loaded?.corners).toHaveLength(4);
    expect(loaded?.matrix[8]).toBeCloseTo(1, 6);

    // Corrupt JSON should safely return null
    window.localStorage.setItem(HOMOGRAPHY_STORAGE_KEY, '{not valid json');
    expect(loadStoredHomography()).toBeNull();

    // Wrong array length should safely return null
    window.localStorage.setItem(
      HOMOGRAPHY_STORAGE_KEY,
      JSON.stringify({ matrix: [1, 2, 3], corners })
    );
    expect(loadStoredHomography()).toBeNull();

    // Non-finite matrix entry should safely return null
    window.localStorage.setItem(
      HOMOGRAPHY_STORAGE_KEY,
      JSON.stringify({
        matrix: [1, 0, 0, 0, 1, 0, 0, 0, null],
        corners,
      })
    );
    expect(loadStoredHomography()).toBeNull();

    // Reset clears storage
    saveHomography(solved.matrix, corners, solved.maxReprojectionErrorM);
    resetHomography();
    expect(window.localStorage.getItem(HOMOGRAPHY_STORAGE_KEY)).toBeNull();
    expect(loadStoredHomography()).toBeNull();
  });
});
