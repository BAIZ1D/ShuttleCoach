import { COURT_BOUNDS, COURT_DIMENSIONS, T_POINTS } from '../config/policyConfig';

export const SVG_UNITS_PER_METER = 100;

export const VIEWBOX = {
  minX: -100,
  minY: -100,
  width: 718,
  height: 1540,
  string: '-100 -100 718 1540',
} as const;

export const COURT = {
  widthM: COURT_DIMENSIONS.width_m,
  lengthM: COURT_DIMENSIONS.length_m,
  netYM: COURT_DIMENSIONS.net_y_m,
  shortServiceOffsetM: 1.98,
  doublesAlleyM: 0.46,
  doublesBackM: 0.76,
} as const;

export const ENVELOPE = {
  minX: COURT_BOUNDS.MIN_ENVELOPE_X,
  maxX: COURT_BOUNDS.MAX_ENVELOPE_X,
  minY: COURT_BOUNDS.MIN_ENVELOPE_Y,
  maxY: COURT_BOUNDS.MAX_ENVELOPE_Y,
} as const;

export const LEGAL_BOUNDS = {
  minX: COURT_BOUNDS.MIN_LEGAL_X,
  maxX: COURT_BOUNDS.MAX_LEGAL_X,
  minY: COURT_BOUNDS.MIN_LEGAL_Y,
  maxY: COURT_BOUNDS.MAX_LEGAL_Y,
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Clamps any (xM, yM) meter pair to the physical run-off envelope [-1.0, 6.18] x [-1.0, 14.4].
 * Non-finite values fall back to the player's T-point.
 */
export function clampToEnvelope(
  xM: number,
  yM: number
): { xM: number; yM: number } {
  const safeX = Number.isFinite(xM) ? xM : T_POINTS.PLAYER_T_X_M;
  const safeY = Number.isFinite(yM) ? yM : T_POINTS.PLAYER_T_Y_M;

  return {
    xM: clamp(safeX, ENVELOPE.minX, ENVELOPE.maxX),
    yM: clamp(safeY, ENVELOPE.minY, ENVELOPE.maxY),
  };
}

/**
 * Enforces near-court invariance (y <= 6.60m for 'near', y >= 6.80m for 'far')
 * within the physical run-off envelope.
 */
export function clampToHalfCourt(
  xM: number,
  yM: number,
  half: 'near' | 'far'
): { xM: number; yM: number } {
  const defaultX =
    half === 'near' ? T_POINTS.PLAYER_T_X_M : T_POINTS.OPPONENT_T_X_M;
  const defaultY =
    half === 'near' ? T_POINTS.PLAYER_T_Y_M : T_POINTS.OPPONENT_T_Y_M;

  const safeX = Number.isFinite(xM) ? xM : defaultX;
  const safeY = Number.isFinite(yM) ? yM : defaultY;

  const minY = half === 'near' ? ENVELOPE.minY : LEGAL_BOUNDS.minY;
  const maxY =
    half === 'near'
      ? Number((COURT.netYM - 0.1).toFixed(2))
      : ENVELOPE.maxY;

  return {
    xM: clamp(safeX, ENVELOPE.minX, ENVELOPE.maxX),
    yM: clamp(safeY, minY, maxY),
  };
}

/**
 * Snaps far-court landing coordinates to legal singles bounds [0.10, 5.08] x [6.80, 13.30].
 */
export function snapToLegalCourt(
  xM: number,
  yM: number
): { xM: number; yM: number } {
  const safeX = Number.isFinite(xM) ? xM : T_POINTS.OPPONENT_T_X_M;
  const safeY = Number.isFinite(yM) ? yM : T_POINTS.OPPONENT_T_Y_M;

  return {
    xM: clamp(safeX, LEGAL_BOUNDS.minX, LEGAL_BOUNDS.maxX),
    yM: clamp(safeY, LEGAL_BOUNDS.minY, LEGAL_BOUNDS.maxY),
  };
}

/**
 * Projects physical court meters (xM, yM) to SVG user coordinates (1m = 100 units, inverted Y).
 */
export function metersToSvg(
  xM: number,
  yM: number
): { x: number; y: number } {
  const safeX = Number.isFinite(xM) ? xM : T_POINTS.PLAYER_T_X_M;
  const safeY = Number.isFinite(yM) ? yM : T_POINTS.PLAYER_T_Y_M;

  return {
    x: safeX * SVG_UNITS_PER_METER,
    y: (COURT.lengthM - safeY) * SVG_UNITS_PER_METER,
  };
}

/**
 * Converts browser client coordinates to physical court meters using preserveAspectRatio="xMidYMid meet"
 * math against the SVG element's bounding rect (no getScreenCTM() dependency).
 */
export function svgToMeters(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
): { xM: number; yM: number } {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { xM: T_POINTS.PLAYER_T_X_M, yM: T_POINTS.PLAYER_T_Y_M };
  }

  const scale = Math.min(
    rect.width / VIEWBOX.width,
    rect.height / VIEWBOX.height
  );
  const renderedWidth = VIEWBOX.width * scale;
  const renderedHeight = VIEWBOX.height * scale;
  const offsetX = rect.left + (rect.width - renderedWidth) / 2;
  const offsetY = rect.top + (rect.height - renderedHeight) / 2;

  const svgX = VIEWBOX.minX + (clientX - offsetX) / scale;
  const svgY = VIEWBOX.minY + (clientY - offsetY) / scale;

  const rawXM = svgX / SVG_UNITS_PER_METER;
  const rawYM = COURT.lengthM - svgY / SVG_UNITS_PER_METER;

  return clampToEnvelope(rawXM, rawYM);
}

/**
 * Discretizes far-court landing coordinates into Zones 1-9 matching `src/data/homography.py`,
 * returning 10 for near-court or out-of-bounds coordinates.
 */
export function discretizeZone(xM: number, yM: number): number {
  if (!Number.isFinite(xM) || !Number.isFinite(yM)) {
    return 10;
  }

  if (xM < 0.0 || xM > COURT.widthM || yM < COURT.netYM || yM > COURT.lengthM) {
    return 10;
  }

  let row: number;
  if (yM < 8.9333) {
    row = 0; // Forecourt
  } else if (yM < 11.1667) {
    row = 1; // Midcourt
  } else {
    row = 2; // Rearcourt
  }

  const colWidth = COURT.widthM / 3.0;
  let col: number;
  if (xM < colWidth) {
    col = 0; // Left
  } else if (xM < colWidth * 2.0) {
    col = 1; // Center
  } else {
    col = 2; // Right
  }

  return row * 3 + col + 1;
}
