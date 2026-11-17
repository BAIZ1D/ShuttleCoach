import { COURT } from '../utils/courtGeometry';

export interface Point2D {
  x: number;
  y: number;
}

export type HomographyMatrix = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface StoredHomography {
  matrix: HomographyMatrix;
  corners: [Point2D, Point2D, Point2D, Point2D];
  maxReprojectionErrorM: number;
  calibratedAt: string;
}

export type QuadValidationResult =
  | { valid: true }
  | { valid: false; reason: string };

export interface HomographySolveResult {
  matrix: HomographyMatrix;
  maxReprojectionErrorM: number;
  cornerErrorsM: [number, number, number, number];
}

export const HOMOGRAPHY_STORAGE_KEY = 'shuttlecoach_court_homography_v2';

/**
 * BWF singles court corners in clockwise order:
 * 1. Far-Left (0, 13.40)
 * 2. Far-Right (5.18, 13.40)
 * 3. Near-Right (5.18, 0)
 * 4. Near-Left (0, 0)
 */
export const BWF_SINGLES_CORNERS_M: readonly [
  Point2D,
  Point2D,
  Point2D,
  Point2D,
] = [
  { x: 0, y: COURT.lengthM },
  { x: COURT.widthM, y: COURT.lengthM },
  { x: COURT.widthM, y: 0 },
  { x: 0, y: 0 },
] as const;

const MIN_TRIANGLE_AREA_PX2 = 100;
const MAX_REPROJECTION_ERROR_M = 0.15;
const PIVOT_EPSILON = 1e-10;
const W_EPSILON = 1e-9;

function isFinitePoint(p: unknown): p is Point2D {
  if (typeof p !== 'object' || p === null) return false;
  const candidate = p as Record<string, unknown>;
  return (
    typeof candidate.x === 'number' &&
    Number.isFinite(candidate.x) &&
    typeof candidate.y === 'number' &&
    Number.isFinite(candidate.y)
  );
}

function cross2D(a: Point2D, b: Point2D, c: Point2D): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/**
 * Validate 4 calibration corner points against degeneracy, collinearity,
 * and self-intersection (bowtie) before solving the 8x8 DLT system.
 */
export function validateCalibrationQuad(
  points: readonly Point2D[]
): QuadValidationResult {
  if (!Array.isArray(points) || points.length !== 4) {
    return {
      valid: false,
      reason: 'Select all 4 singles court corners in clockwise order.',
    };
  }

  for (let i = 0; i < 4; i++) {
    if (!isFinitePoint(points[i])) {
      return {
        valid: false,
        reason: `Corner ${i + 1} has non-finite coordinates.`,
      };
    }
  }

  let expectedSign = 0;
  for (let i = 0; i < 4; i++) {
    const a = points[i];
    const b = points[(i + 1) % 4];
    const c = points[(i + 2) % 4];
    const cross = cross2D(a, b, c);
    const area = 0.5 * Math.abs(cross);

    if (area < MIN_TRIANGLE_AREA_PX2) {
      return {
        valid: false,
        reason:
          'Corners are too close or collinear. Tap the 4 distinct outer singles corners.',
      };
    }

    const sign = cross > 0 ? 1 : -1;
    if (expectedSign === 0) {
      expectedSign = sign;
    } else if (sign !== expectedSign) {
      return {
        valid: false,
        reason:
          'Corners must be tapped in clockwise order without crossing edges.',
      };
    }
  }

  return { valid: true };
}

/**
 * Solve an 8x8 linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem8x8(A: number[][], b: number[]): number[] {
  const n = 8;
  const aug = A.map((row, idx) => [...row, b[idx]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(aug[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }

    if (maxAbs < PIVOT_EPSILON || !Number.isFinite(maxAbs)) {
      throw new Error(
        'Singular homography matrix: selected corners cannot form a valid court plane.'
      );
    }

    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }

    const pivotVal = aug[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / pivotVal;
      if (factor === 0) continue;
      for (let k = col; k <= n; k++) {
        aug[row][k] -= factor * aug[col][k];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = aug[row][n];
    for (let col = row + 1; col < n; col++) {
      sum -= aug[row][col] * x[col];
    }
    const diag = aug[row][row];
    if (Math.abs(diag) < PIVOT_EPSILON || !Number.isFinite(diag)) {
      throw new Error('Singular homography matrix during back-substitution.');
    }
    x[row] = sum / diag;
    if (!Number.isFinite(x[row])) {
      throw new Error('Non-finite homography solution.');
    }
  }

  return x;
}

/**
 * Project a 2D pixel coordinate (u, v) into BWF singles court meters (xM, yM).
 */
export function pixelToCourtMeters(
  H: readonly number[],
  u: number,
  v: number
): { xM: number; yM: number } {
  if (H.length !== 9 || !Number.isFinite(u) || !Number.isFinite(v)) {
    throw new Error('Invalid homography matrix or pixel coordinate.');
  }

  const w = H[6] * u + H[7] * v + H[8];
  if (!Number.isFinite(w) || Math.abs(w) < W_EPSILON) {
    throw new Error('Projective division near zero (horizon singularity).');
  }

  const xM = (H[0] * u + H[1] * v + H[2]) / w;
  const yM = (H[3] * u + H[4] * v + H[5]) / w;
  if (!Number.isFinite(xM) || !Number.isFinite(yM)) {
    throw new Error('Non-finite projected court coordinates.');
  }

  return { xM, yM };
}

/**
 * Solve the 4-point Direct Linear Transform (8x8 system, h_33 = 1) mapping
 * image pixels to BWF singles court meters [0, 5.18] x [0, 13.40].
 */
export function solveHomographyDLT(
  srcPixels: readonly Point2D[],
  dstMeters: readonly Point2D[] = BWF_SINGLES_CORNERS_M
): HomographySolveResult {
  const validation = validateCalibrationQuad(srcPixels);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  if (dstMeters.length !== 4 || !dstMeters.every(isFinitePoint)) {
    throw new Error('Destination court corners must contain 4 finite points.');
  }

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const { x: u, y: v } = srcPixels[i];
    const { x: X, y: Y } = dstMeters[i];

    A.push([u, v, 1, 0, 0, 0, -X * u, -X * v]);
    b.push(X);

    A.push([0, 0, 0, u, v, 1, -Y * u, -Y * v]);
    b.push(Y);
  }

  const h = solveLinearSystem8x8(A, b);
  const matrix: HomographyMatrix = [
    h[0],
    h[1],
    h[2],
    h[3],
    h[4],
    h[5],
    h[6],
    h[7],
    1,
  ];

  const cornerErrors: number[] = [];
  let maxError = 0;
  for (let i = 0; i < 4; i++) {
    const projected = pixelToCourtMeters(matrix, srcPixels[i].x, srcPixels[i].y);
    const err = Math.hypot(
      projected.xM - dstMeters[i].x,
      projected.yM - dstMeters[i].y
    );
    if (!Number.isFinite(err)) {
      throw new Error('Reprojection error is non-finite.');
    }
    cornerErrors.push(err);
    if (err > maxError) {
      maxError = err;
    }
  }

  if (maxError > MAX_REPROJECTION_ERROR_M) {
    throw new Error(
      `Calibration reprojection error (${maxError.toFixed(3)} m) exceeds ${MAX_REPROJECTION_ERROR_M} m limit.`
    );
  }

  return {
    matrix,
    maxReprojectionErrorM: maxError,
    cornerErrorsM: [
      cornerErrors[0],
      cornerErrors[1],
      cornerErrors[2],
      cornerErrors[3],
    ],
  };
}

/**
 * Safely parse and validate stored calibration from localStorage.
 */
export function loadStoredHomography(): StoredHomography | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(HOMOGRAPHY_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;

    const record = parsed as Record<string, unknown>;
    if (!Array.isArray(record.matrix) || record.matrix.length !== 9) {
      return null;
    }
    if (
      !record.matrix.every(
        (v): v is number => typeof v === 'number' && Number.isFinite(v)
      )
    ) {
      return null;
    }

    if (!Array.isArray(record.corners) || record.corners.length !== 4) {
      return null;
    }
    if (!record.corners.every(isFinitePoint)) {
      return null;
    }

    const maxErr =
      typeof record.maxReprojectionErrorM === 'number' &&
      Number.isFinite(record.maxReprojectionErrorM)
        ? record.maxReprojectionErrorM
        : 0;

    const calibratedAt =
      typeof record.calibratedAt === 'string'
        ? record.calibratedAt
        : new Date(0).toISOString();

    return {
      matrix: [
        record.matrix[0],
        record.matrix[1],
        record.matrix[2],
        record.matrix[3],
        record.matrix[4],
        record.matrix[5],
        record.matrix[6],
        record.matrix[7],
        record.matrix[8],
      ],
      corners: [
        { x: record.corners[0].x, y: record.corners[0].y },
        { x: record.corners[1].x, y: record.corners[1].y },
        { x: record.corners[2].x, y: record.corners[2].y },
        { x: record.corners[3].x, y: record.corners[3].y },
      ],
      maxReprojectionErrorM: maxErr,
      calibratedAt,
    };
  } catch {
    return null;
  }
}

export function saveHomography(
  matrix: HomographyMatrix,
  corners: readonly Point2D[],
  maxReprojectionErrorM = 0
): StoredHomography {
  if (matrix.length !== 9 || corners.length !== 4) {
    throw new Error('Cannot save invalid homography payload.');
  }

  const payload: StoredHomography = {
    matrix: [...matrix] as unknown as HomographyMatrix,
    corners: [
      { x: corners[0].x, y: corners[0].y },
      { x: corners[1].x, y: corners[1].y },
      { x: corners[2].x, y: corners[2].y },
      { x: corners[3].x, y: corners[3].y },
    ],
    maxReprojectionErrorM: Number.isFinite(maxReprojectionErrorM)
      ? maxReprojectionErrorM
      : 0,
    calibratedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(HOMOGRAPHY_STORAGE_KEY, JSON.stringify(payload));
  }

  return payload;
}

export function resetHomography(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(HOMOGRAPHY_STORAGE_KEY);
  }
}
