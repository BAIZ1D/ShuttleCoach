/**
 * Quadratic Bezier SVG path generator, incoming trajectory trimming/midpoint math,
 * return pill badge layout with viewBox clamping and collision avoidance, and
 * win-probability confidence color mapping.
 */

const COURT_CENTER_X = 259;

const INCOMING_MIDPOINT_MIN_X = -70;
const INCOMING_MIDPOINT_MAX_X = 588;
const INCOMING_MIDPOINT_MIN_Y = -70;
const INCOMING_MIDPOINT_MAX_Y = 1410;

const PILL_VIEWBOX_MIN_X = -86;
const PILL_VIEWBOX_MAX_X = 604;
const PILL_VIEWBOX_MIN_Y = -84;
const PILL_VIEWBOX_MAX_Y = 1424;

const PILL_HORIZONTAL_GAP = 6;
const PILL_VERTICAL_CLEARANCE = 48;

const THAI_COMBINING_MARKS = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g;

export interface IncomingTrajectoryGeometry {
  pathD: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
  midpoint: { x: number; y: number };
}

export interface ReturnPillInput {
  rank: number;
  targetX: number;
  targetY: number;
  label: string;
  isActive: boolean;
}

export interface ReturnPillLayout {
  rank: number;
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

function safeFinite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

export function getConfidenceColor(winProb: number): string {
  if (!Number.isFinite(winProb) || winProb < 0.45) {
    return '#F97316';
  }
  if (winProb >= 0.6) {
    return '#22C55E';
  }
  return '#F59E0B';
}

export function buildTrajectoryPath(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  rank = 1
): string {
  const dx = endX - startX;
  const dy = endY - startY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  // Offset control point slightly per rank so Top-3 paths never overlap identically
  const direction = rank === 2 ? 1 : rank === 3 ? -1 : 0.45;
  const arcMagnitude = Math.min(Math.max(len * 0.14, 24), 90) * direction;

  const midX = (startX + endX) / 2 + nx * arcMagnitude;
  const midY = (startY + endY) / 2 + ny * arcMagnitude;

  return `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
}

/**
 * Builds a trimmed quadratic Bezier arc for the opponent's incoming shot
 * (Opp puck -> Shuttle/Me puck) plus its clamped B(0.5) midpoint for the label pill.
 */
export function buildIncomingTrajectory(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  startTrim = 34,
  endTrim = 30
): IncomingTrajectoryGeometry {
  const sx = safeFinite(startX, COURT_CENTER_X);
  const sy = safeFinite(startY, 200);
  const ex = safeFinite(endX, COURT_CENTER_X);
  const ey = safeFinite(endY, 1000);
  const rawStartTrim = Math.max(0, safeFinite(startTrim, 34));
  const rawEndTrim = Math.max(0, safeFinite(endTrim, 30));

  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.hypot(dx, dy);

  if (len < 1) {
    const p0 = { x: sx, y: sy - 2 };
    const p1 = { x: sx, y: sy };
    const p2 = { x: sx, y: sy + 2 };
    const midpoint = {
      x: clamp(sx, INCOMING_MIDPOINT_MIN_X, INCOMING_MIDPOINT_MAX_X),
      y: clamp(sy, INCOMING_MIDPOINT_MIN_Y, INCOMING_MIDPOINT_MAX_Y),
    };
    return {
      pathD: `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
      start: p0,
      end: p2,
      midpoint,
    };
  }

  const ux = dx / len;
  const uy = dy / len;

  const useProportionalTrim = len < 72 || rawStartTrim + rawEndTrim >= len - 4;
  const effectiveStartTrim = useProportionalTrim ? len * 0.2 : rawStartTrim;
  const effectiveEndTrim = useProportionalTrim ? len * 0.2 : rawEndTrim;

  const p0 = {
    x: sx + ux * effectiveStartTrim,
    y: sy + uy * effectiveStartTrim,
  };
  const p2 = {
    x: ex - ux * effectiveEndTrim,
    y: ey - uy * effectiveEndTrim,
  };

  const trimmedLen = Math.hypot(p2.x - p0.x, p2.y - p0.y);
  const nx = -uy;
  const ny = ux;
  const chordMidX = (p0.x + p2.x) / 2;
  const chordMidY = (p0.y + p2.y) / 2;

  // Curve gently toward court center (x = 259) so the midpoint pill stays inside singles bounds
  let curveSign = 1;
  if (Math.abs(nx) > 1e-6) {
    const toCenter = COURT_CENTER_X - chordMidX;
    curveSign = toCenter === 0 ? 1 : toCenter * nx >= 0 ? 1 : -1;
  }

  const arcMagnitude = Math.min(trimmedLen * 0.1, 52) * curveSign;
  const p1 = {
    x: chordMidX + nx * arcMagnitude,
    y: chordMidY + ny * arcMagnitude,
  };

  const rawMidX = 0.25 * p0.x + 0.5 * p1.x + 0.25 * p2.x;
  const rawMidY = 0.25 * p0.y + 0.5 * p1.y + 0.25 * p2.y;
  const midpoint = {
    x: clamp(rawMidX, INCOMING_MIDPOINT_MIN_X, INCOMING_MIDPOINT_MAX_X),
    y: clamp(rawMidY, INCOMING_MIDPOINT_MIN_Y, INCOMING_MIDPOINT_MAX_Y),
  };

  return {
    pathD: `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    start: p0,
    end: p2,
    midpoint,
  };
}

/**
 * Estimates SVG pill badge width for Latin and Thai strings without over-widening
 * on Thai combining vowel/tone marks.
 */
export function estimateSvgPillWidth(
  label: string,
  fontSize: number,
  horizontalPadding = 28
): number {
  const safeFontSize = Math.max(8, safeFinite(fontSize, 22));
  const safePadding = Math.max(0, safeFinite(horizontalPadding, 28));
  const visibleCharCount = label.replace(THAI_COMBINING_MARKS, '').length;
  const estimated = visibleCharCount * safeFontSize * 0.58 + safePadding;
  return Math.round(clamp(estimated, 120, 320));
}

function intervalsOverlapHorizontally(
  x1: number,
  w1: number,
  x2: number,
  w2: number
): boolean {
  return (
    x1 < x2 + w2 + PILL_HORIZONTAL_GAP && x2 < x1 + w1 + PILL_HORIZONTAL_GAP
  );
}

function getMinVerticalClearance(
  x: number,
  width: number,
  candidateY: number,
  height: number,
  placed: ReadonlyArray<ReturnPillLayout>
): number {
  const candidateCy = candidateY + height / 2;
  let minDist = Infinity;
  for (const other of placed) {
    if (intervalsOverlapHorizontally(x, width, other.x, other.width)) {
      const dist = Math.abs(candidateCy - other.centerY);
      if (dist < minDist) {
        minDist = dist;
      }
    }
  }
  return minDist;
}

/**
 * Computes viewBox-clamped, collision-separated SVG layouts for Top-3 return pill badges.
 * Active pill retains priority placement; overlapping lower-priority pills nudge vertically.
 */
export function computeReturnPillLayouts(
  items: ReadonlyArray<ReturnPillInput>
): ReturnPillLayout[] {
  if (items.length === 0) {
    return [];
  }

  interface WorkingPill {
    index: number;
    rank: number;
    targetY: number;
    isActive: boolean;
    x: number;
    baseY: number;
    width: number;
    height: number;
  }

  const working: WorkingPill[] = items.map((item, index) => {
    const targetX = safeFinite(item.targetX, COURT_CENTER_X);
    const targetY = safeFinite(item.targetY, 335);
    const height = item.isActive ? 44 : 38;
    const fontSize = item.isActive ? 24 : 21;
    const width = estimateSvgPillWidth(
      item.label,
      fontSize,
      item.isActive ? 30 : 24
    );

    const anchorCy = targetY < 60 ? targetY + 44 : targetY - 44;
    const x = clamp(
      targetX - width / 2,
      PILL_VIEWBOX_MIN_X,
      PILL_VIEWBOX_MAX_X - width
    );
    const baseY = clamp(
      anchorCy - height / 2,
      PILL_VIEWBOX_MIN_Y,
      PILL_VIEWBOX_MAX_Y - height
    );

    return {
      index,
      rank: item.rank,
      targetY,
      isActive: item.isActive,
      x,
      baseY,
      width,
      height,
    };
  });

  // Active pill first (priority 0), then ascending targetY, then ascending rank
  working.sort((a, b) => {
    if (a.isActive !== b.isActive) {
      return a.isActive ? -1 : 1;
    }
    if (a.targetY !== b.targetY) {
      return a.targetY - b.targetY;
    }
    return a.rank - b.rank;
  });

  const placed: ReturnPillLayout[] = [];
  const resultByIndex = new Map<number, ReturnPillLayout>();
  const nudgeOffsets = [48, -48, 96, -96];

  for (const pill of working) {
    const maxY = PILL_VIEWBOX_MAX_Y - pill.height;
    let chosenY = pill.baseY;
    const baseClearance = getMinVerticalClearance(
      pill.x,
      pill.width,
      pill.baseY,
      pill.height,
      placed
    );

    if (baseClearance < PILL_VERTICAL_CLEARANCE) {
      let bestY = pill.baseY;
      let bestClearance = baseClearance;
      let foundClean = false;

      for (const offset of nudgeOffsets) {
        const candidateY = clamp(pill.baseY + offset, PILL_VIEWBOX_MIN_Y, maxY);
        const clearance = getMinVerticalClearance(
          pill.x,
          pill.width,
          candidateY,
          pill.height,
          placed
        );

        if (clearance >= PILL_VERTICAL_CLEARANCE) {
          chosenY = candidateY;
          foundClean = true;
          break;
        }

        if (clearance > bestClearance) {
          bestClearance = clearance;
          bestY = candidateY;
        }
      }

      if (!foundClean) {
        chosenY = bestY;
      }
    }

    const layout: ReturnPillLayout = {
      rank: pill.rank,
      x: pill.x,
      y: chosenY,
      width: pill.width,
      height: pill.height,
      centerX: pill.x + pill.width / 2,
      centerY: chosenY + pill.height / 2,
    };

    placed.push(layout);
    resultByIndex.set(pill.index, layout);
  }

  return items.map((_, index) => resultByIndex.get(index)!);
}
