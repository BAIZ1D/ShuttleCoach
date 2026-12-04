import { T_POINTS } from '../config/policyConfig';
import type { ActiveRank } from '../hooks/useTacticalBoard';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { Language, TacticalRecommendation } from '../types/tactical';
import {
  buildIncomingTrajectory,
  buildTrajectoryPath,
  computeReturnPillLayouts,
  estimateSvgPillWidth,
  getConfidenceColor,
} from '../utils/bezierPath';
import { COURT, metersToSvg } from '../utils/courtGeometry';

export interface CourtOverlayProps {
  recommendation: TacticalRecommendation | null;
  activeRank: ActiveRank;
  playerX: number;
  playerY: number;
  shuttleX?: number | null;
  shuttleY?: number | null;
  opponentX?: number;
  opponentY?: number;
  incomingStrokeCode?: number;
  language?: Language;
  onSelectRank: (rank: ActiveRank) => void;
}

function getPctAccentColor(winProb: number): string {
  if (!Number.isFinite(winProb) || winProb < 0.45) {
    return '#FB923C';
  }
  if (winProb >= 0.6) {
    return '#4ADE80';
  }
  return '#FBBF24';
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
  opponentX,
  opponentY,
  incomingStrokeCode,
  language = 'en',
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

  // Incoming shot geometry (hidden during Serve Start code === 10)
  const showIncomingShot =
    typeof opponentX === 'number' &&
    Number.isFinite(opponentX) &&
    typeof opponentY === 'number' &&
    Number.isFinite(opponentY) &&
    incomingStrokeCode !== 10;

  const incomingShot = showIncomingShot
    ? (() => {
        const oppSvg = metersToSvg(opponentX, opponentY);
        const geometry = buildIncomingTrajectory(
          oppSvg.x,
          oppSvg.y,
          startSvg.x,
          startSvg.y,
          34,
          30
        );
        const strokeName = getLocalizedStrokeName(
          incomingStrokeCode ?? 2,
          language
        );
        const labelText = `↓ ${strokeName}`;
        const pillHeight = 36;
        const pillWidth = estimateSvgPillWidth(labelText, 22, 24);
        return {
          geometry,
          strokeName,
          labelText,
          pillWidth,
          pillHeight,
        };
      })()
    : null;

  // Render inactive arrows and pills first so active arrow & pill always sit on top
  const orderedCandidates = [...candidates].sort((a, b) => {
    if (a.rank === activeCandidate.rank) return 1;
    if (b.rank === activeCandidate.rank) return -1;
    return a.rank - b.rank;
  });

  const orderedCandidateMeta = orderedCandidates.map((candidate) => {
    const endSvg = metersToSvg(candidate.landing_x_m, candidate.landing_y_m);
    const strokeLabel = getLocalizedStrokeName(candidate.stroke_code, language);
    const winPct = Math.round(candidate.win_prob * 100);
    const fullLabel = `#${candidate.rank} ${strokeLabel} · ${winPct}%`;
    const isActive = candidate.rank === activeCandidate.rank;
    return {
      candidate,
      endSvg,
      strokeLabel,
      winPct,
      fullLabel,
      isActive,
    };
  });

  const returnPillLayouts = computeReturnPillLayouts(
    orderedCandidateMeta.map((item) => ({
      rank: item.candidate.rank,
      targetX: item.endSvg.x,
      targetY: item.endSvg.y,
      label: item.fullLabel,
      isActive: item.isActive,
    }))
  );

  return (
    <g data-testid="court-overlay">
      <defs>
        <marker
          id="arrowhead-incoming"
          markerWidth="8"
          markerHeight="8"
          refX="6.5"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M 0 0.8 L 7.5 4 L 0 7.2 Z" fill="#38BDF8" />
        </marker>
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

      {/* Opponent Incoming Shot Arrow & Midpoint Pill (UX-01) */}
      {incomingShot && (
        <g>
          <path
            data-testid="incoming-shot-arrow"
            aria-label={t('court.incomingArrowAria', language, {
              stroke: incomingShot.strokeName,
            })}
            d={incomingShot.geometry.pathD}
            fill="none"
            stroke="#38BDF8"
            strokeWidth={3}
            strokeDasharray="10 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            markerEnd="url(#arrowhead-incoming)"
            pointerEvents="none"
          />
          <g data-testid="incoming-shot-label" pointerEvents="none">
            <rect
              x={incomingShot.geometry.midpoint.x - incomingShot.pillWidth / 2}
              y={incomingShot.geometry.midpoint.y - incomingShot.pillHeight / 2}
              width={incomingShot.pillWidth}
              height={incomingShot.pillHeight}
              rx={18}
              fill="rgba(29, 78, 216, 0.94)"
              stroke="#BAE6FD"
              strokeWidth={2}
            />
            <text
              x={incomingShot.geometry.midpoint.x}
              y={incomingShot.geometry.midpoint.y}
              fill="#FFFFFF"
              fontSize="22"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {incomingShot.labelText}
            </text>
          </g>
        </g>
      )}

      {/* Top-3 Bezier Trajectory Arrows & Static Inactive Landing Rings */}
      {orderedCandidateMeta.map(({ candidate, endSvg, strokeLabel, isActive }) => {
        const pathD = buildTrajectoryPath(
          startSvg.x,
          startSvg.y,
          endSvg.x,
          endSvg.y,
          candidate.rank
        );
        const color = getConfidenceColor(candidate.win_prob);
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
              aria-label={`Rank ${candidate.rank}: ${strokeLabel}`}
              d={pathD}
              fill="none"
              stroke={color}
              strokeWidth={isActive ? 3.5 : 2}
              strokeOpacity={isActive ? 1 : 0.72}
              strokeDasharray={isActive ? undefined : '8 6'}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              markerEnd={`url(#${markerId})`}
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
            {!isActive && (
              <g
                data-testid={`target-ring-${candidate.rank}`}
                transform={`translate(${endSvg.x}, ${endSvg.y})`}
                pointerEvents="none"
              >
                <circle
                  r="11"
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  strokeOpacity="0.85"
                />
                <circle r="4" fill={color} fillOpacity="0.9" />
              </g>
            )}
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
            stroke="#F59E0B"
            strokeWidth="3"
            strokeDasharray="7 5"
          />
          <line
            x1="-14"
            y1="0"
            x2="14"
            y2="0"
            stroke="#F59E0B"
            strokeWidth="2.5"
          />
          <line
            x1="0"
            y1="-14"
            x2="0"
            y2="14"
            stroke="#F59E0B"
            strokeWidth="2.5"
          />
        </g>
      )}

      {/* Tappable #1 / #2 / #3 Return Pill Badges (inactive first, active topmost) */}
      {orderedCandidateMeta.map(
        ({ candidate, strokeLabel, winPct, isActive }, index) => {
          const layout = returnPillLayouts[index];
          const color = getConfidenceColor(candidate.win_prob);
          const pctAccentColor = getPctAccentColor(candidate.win_prob);

          return (
            <g
              key={`return-pill-${candidate.rank}`}
              data-testid={`return-pill-${candidate.rank}`}
              data-active={isActive ? 'true' : 'false'}
              role="button"
              tabIndex={0}
              aria-pressed={isActive}
              aria-label={t('court.returnPillAria', language, {
                rank: candidate.rank,
                stroke: strokeLabel,
                pct: winPct,
              })}
              className="cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelectRank(candidate.rank as ActiveRank);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectRank(candidate.rank as ActiveRank);
                }
              }}
            >
              <rect
                x={layout.x}
                y={layout.y}
                width={layout.width}
                height={layout.height}
                rx={isActive ? 22 : 19}
                fill="#0F172A"
                fillOpacity={isActive ? 0.95 : 0.78}
                stroke={color}
                strokeWidth={isActive ? 2.5 : 1.5}
              />
              <text
                x={layout.centerX}
                y={layout.centerY}
                fontSize={isActive ? 24 : 21}
                fontWeight="600"
                textAnchor="middle"
                dominantBaseline="central"
                pointerEvents="none"
              >
                <tspan fill={isActive ? '#FFFFFF' : '#F1F5F9'}>
                  {`#${candidate.rank} ${strokeLabel} · `}
                </tspan>
                <tspan fill={isActive ? pctAccentColor : '#F1F5F9'}>
                  {`${winPct}%`}
                </tspan>
              </text>
            </g>
          );
        }
      )}
    </g>
  );
}
