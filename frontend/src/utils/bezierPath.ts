/**
 * Quadratic Bezier SVG path generator and win-probability confidence color mapping.
 */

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
