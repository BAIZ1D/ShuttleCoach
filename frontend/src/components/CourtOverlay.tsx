import { T_POINTS } from '../config/policyConfig';
import type { ActiveRank } from '../hooks/useTacticalBoard';
import type { TacticalRecommendation } from '../types/tactical';
import { buildTrajectoryPath, getConfidenceColor } from '../utils/bezierPath';
import { COURT, metersToSvg } from '../utils/courtGeometry';

export interface CourtOverlayProps {
  recommendation: TacticalRecommendation | null;
  activeRank: ActiveRank;
  playerX: number;
  playerY: number;
  shuttleX?: number | null;
  shuttleY?: number | null;
  onSelectRank: (rank: ActiveRank) => void;
}

const ZONE_Y_BANDS: ReadonlyArray<readonly [number, number]> = [
  [COURT.netYM, 8.9333],
  [8.9333, 11.1667],
  [11.1667, COURT.lengthM],
];

function getZoneRectSvg(zone: number): {
  x: number;
  y: number;
  width: number;
  height: number;
} | null {
  if (!Number.isInteger(zone) || zone < 1 || zone > 9) {
    return null;
  }
  const zeroBased = zone - 1;
  const row = Math.floor(zeroBased / 3);
  const col = zeroBased % 3;
  const colWidth = COURT.widthM / 3;
  const [yMin, yMax] = ZONE_Y_BANDS[row];

  const topLeft = metersToSvg(col * colWidth, yMax);
  const bottomRight = metersToSvg((col + 1) * colWidth, yMin);

  return {
    x: topLeft.x,
    y: topLeft.y,
    width: bottomRight.x - topLeft.x,
    height: bottomRight.y - topLeft.y,
  };
}

export function CourtOverlay({
  recommendation,
  activeRank,
  playerX,
  playerY,
  shuttleX,
  shuttleY,
  onSelectRank,
}: CourtOverlayProps) {
  if (!recommendation) {
    return null;
  }

  const candidates = [recommendation.primary, ...recommendation.alternatives];
  const activeCandidate =
    candidates.find((c) => c.rank === activeRank) ?? recommendation.primary;

  const startX =
    typeof shuttleX === 'number' && Number.isFinite(shuttleX)
      ? shuttleX
      : playerX;
  const startY =
    typeof shuttleY === 'number' && Number.isFinite(shuttleY)
      ? shuttleY
      : playerY;
  const startSvg = metersToSvg(startX, startY);

  const activeColor = getConfidenceColor(activeCandidate.win_prob);
  const zoneRect = getZoneRectSvg(activeCandidate.landing_zone);
  const reticleSvg = metersToSvg(
    activeCandidate.landing_x_m,
    activeCandidate.landing_y_m
  );
  const tPointSvg = metersToSvg(
    T_POINTS.PLAYER_T_X_M,
    T_POINTS.PLAYER_T_Y_M
  );

  // Render inactive arrows first so active arrow always sits on top
  const orderedCandidates = [...candidates].sort((a, b) => {
    if (a.rank === activeCandidate.rank) return 1;
    if (b.rank === activeCandidate.rank) return -1;
    return a.rank - b.rank;
  });

  return (
    <g data-testid="court-overlay">
      <defs>
        {(['#22C55E', '#F59E0B', '#F97316'] as const).map((hex) => {
          const safeId = `arrowhead-${hex.slice(1)}`;
          return (
            <marker
              key={safeId}
              id={safeId}
              markerWidth="8"
              markerHeight="8"
              refX="6.5"
              refY="4"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M 0 0.8 L 7.5 4 L 0 7.2 Z" fill={hex} />
            </marker>
          );
        })}
      </defs>

      {/* Active 3x3 Target Zone Shading (22% opacity) */}
      {zoneRect && (
        <rect
          data-testid="target-zone-highlight"
          data-zone={activeCandidate.landing_zone}
          x={zoneRect.x}
          y={zoneRect.y}
          width={zoneRect.width}
          height={zoneRect.height}
          fill={activeColor}
          fillOpacity={0.22}
          pointerEvents="none"
        />
      )}

      {/* Top-3 Bezier Trajectory Arrows */}
      {orderedCandidates.map((candidate) => {
        const endSvg = metersToSvg(
          candidate.landing_x_m,
          candidate.landing_y_m
        );
        const pathD = buildTrajectoryPath(
          startSvg.x,
          startSvg.y,
          endSvg.x,
          endSvg.y,
          candidate.rank
        );
        const color = getConfidenceColor(candidate.win_prob);
        const isActive = candidate.rank === activeCandidate.rank;
        const markerId = `arrowhead-${color.slice(1)}`;

        return (
          <g key={candidate.rank}>
            {/* Wide invisible hit target for easy touch selection on alternatives */}
            {!isActive && (
              <path
                d={pathD}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRank(candidate.rank as ActiveRank);
                }}
              />
            )}
            <path
              data-testid={`trajectory-arrow-${candidate.rank}`}
              data-active={isActive ? 'true' : 'false'}
              aria-label={`Rank ${candidate.rank}: ${candidate.stroke_name}`}
              d={pathD}
              fill="none"
              stroke={color}
              strokeWidth={isActive ? 3.5 : 2}
              strokeOpacity={isActive ? 1 : 0.72}
              strokeDasharray={isActive ? undefined : '8 6'}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              markerEnd={isActive ? `url(#${markerId})` : undefined}
              className={isActive ? 'pointer-events-none' : 'cursor-pointer'}
              onPointerDown={
                isActive ? undefined : (e) => e.stopPropagation()
              }
              onClick={
                isActive
                  ? undefined
                  : (e) => {
                      e.stopPropagation();
                      onSelectRank(candidate.rank as ActiveRank);
                    }
              }
            />
          </g>
        );
      })}

      {/* Pulsing Target Reticle at active landing point */}
      <g
        data-testid="target-reticle"
        transform={`translate(${reticleSvg.x}, ${reticleSvg.y})`}
        pointerEvents="none"
      >
        <circle
          r="26"
          fill={activeColor}
          fillOpacity="0.18"
          className="animate-ping"
        />
        <circle
          r="18"
          fill="none"
          stroke={activeColor}
          strokeWidth="3.5"
        />
        <circle r="6" fill={activeColor} />

        {/* Subtle amber dashed outer ring when landing near sideline/baseline */}
        {activeCandidate.has_margin_warning && (
          <circle
            data-testid="margin-warning-ring"
            r="34"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="3.5"
            strokeDasharray="8 6"
          />
        )}
      </g>

      {/* Subtle dashed T-Point Recovery Cue when defensive recovery is advised */}
      {activeCandidate.is_defensive_recovery && (
        <g
          data-testid="t-point-recovery-marker"
          transform={`translate(${tPointSvg.x}, ${tPointSvg.y})`}
          pointerEvents="none"
        >
          <circle
            r="26"
            fill="none"
            stroke="#FACC15"
            strokeWidth="3"
            strokeDasharray="7 5"
          />
          <line
            x1="-14"
            y1="0"
            x2="14"
            y2="0"
            stroke="#FACC15"
            strokeWidth="2.5"
          />
          <line
            x1="0"
            y1="-14"
            x2="0"
            y2="14"
            stroke="#FACC15"
            strokeWidth="2.5"
          />
        </g>
      )}
    </g>
  );
}
