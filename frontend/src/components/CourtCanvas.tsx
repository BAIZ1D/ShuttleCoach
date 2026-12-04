import type { PointerEventHandler, ReactNode, Ref } from 'react';
import { T_POINTS } from '../config/policyConfig';
import type { CourtPointerHandlers } from '../hooks/useCourtPointers';
import { t } from '../i18n/translations';
import type { CourtTheme, Language, TacticalQuery } from '../types/tactical';
import { COURT, VIEWBOX, metersToSvg } from '../utils/courtGeometry';
import { getCourtPalette } from '../utils/themeTokens';
import { getZoneLabelParts } from '../utils/zoneLabels';

export interface CourtCanvasProps {
  theme?: CourtTheme;
  language?: Language;
  query?: TacticalQuery;
  independentShuttle?: boolean;
  activeTargetZone?: number | null;
  pointerHandlers?: CourtPointerHandlers;
  children?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
}

const ZONE_Y_BANDS: ReadonlyArray<readonly [number, number]> = [
  [COURT.netYM, 8.9333],
  [8.9333, 11.1667],
  [11.1667, COURT.lengthM],
];

const FAR_ZONE_LABELS = [
  { zone: 1, xM: COURT.widthM * (1 / 6), yM: 7.8167 },
  { zone: 2, xM: COURT.widthM * (3 / 6), yM: 7.8167 },
  { zone: 3, xM: COURT.widthM * (5 / 6), yM: 7.8167 },
  { zone: 4, xM: COURT.widthM * (1 / 6), yM: 10.05 },
  { zone: 5, xM: COURT.widthM * (3 / 6), yM: 10.05 },
  { zone: 6, xM: COURT.widthM * (5 / 6), yM: 10.05 },
  { zone: 7, xM: COURT.widthM * (1 / 6), yM: 12.2833 },
  { zone: 8, xM: COURT.widthM * (3 / 6), yM: 12.2833 },
  { zone: 9, xM: COURT.widthM * (5 / 6), yM: 12.2833 },
] as const;

function getActiveZoneRectSvg(zone: number | null | undefined): {
  x: number;
  y: number;
  width: number;
  height: number;
} | null {
  if (typeof zone !== 'number' || !Number.isInteger(zone) || zone < 1 || zone > 9) {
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

export function CourtCanvas({
  theme = 'green',
  language = 'en',
  query,
  independentShuttle = false,
  activeTargetZone = null,
  pointerHandlers,
  children,
  svgRef,
  className = '',
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: CourtCanvasProps) {
  const palette = getCourtPalette(theme);

  const playerSvg = metersToSvg(
    query?.player_x_m ?? T_POINTS.PLAYER_T_X_M,
    query?.player_y_m ?? T_POINTS.PLAYER_T_Y_M
  );
  const opponentSvg = metersToSvg(
    query?.opponent_x_m ?? T_POINTS.OPPONENT_T_X_M,
    query?.opponent_y_m ?? T_POINTS.OPPONENT_T_Y_M
  );
  const shuttleSvg = metersToSvg(
    query?.incoming_landing_x_m ?? query?.player_x_m ?? T_POINTS.PLAYER_T_X_M,
    query?.incoming_landing_y_m ?? query?.player_y_m ?? T_POINTS.PLAYER_T_Y_M
  );

  const topLeft = metersToSvg(0, COURT.lengthM);
  const bottomRight = metersToSvg(COURT.widthM, 0);
  const courtWidthSvg = bottomRight.x - topLeft.x;
  const courtHeightSvg = bottomRight.y - topLeft.y;

  const doublesLeftX = metersToSvg(-COURT.doublesAlleyM, 0).x;
  const doublesRightX = metersToSvg(COURT.widthM + COURT.doublesAlleyM, 0).x;
  const doublesBackFarY = metersToSvg(
    0,
    COURT.lengthM - COURT.doublesBackM
  ).y;
  const doublesBackNearY = metersToSvg(0, COURT.doublesBackM).y;

  const netY = metersToSvg(0, COURT.netYM).y;
  const farShortServiceY = metersToSvg(
    0,
    COURT.netYM + COURT.shortServiceOffsetM
  ).y;
  const nearShortServiceY = metersToSvg(
    0,
    COURT.netYM - COURT.shortServiceOffsetM
  ).y;
  const centerX = metersToSvg(COURT.widthM / 2, 0).x;

  const gridCol1X = metersToSvg(COURT.widthM / 3, 0).x;
  const gridCol2X = metersToSvg((COURT.widthM * 2) / 3, 0).x;
  const gridRow1Y = metersToSvg(0, 8.9333).y;
  const gridRow2Y = metersToSvg(0, 11.1667).y;

  const activeZoneRect = getActiveZoneRectSvg(activeTargetZone);

  return (
    <svg
      ref={svgRef}
      viewBox={VIEWBOX.string}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={t('court.ariaLabel', language)}
      data-theme={theme}
      style={{ touchAction: 'none' }}
      className={`w-full h-full select-none touch-none ${className}`}
      onPointerDown={pointerHandlers?.onPointerDown ?? onPointerDown}
      onPointerMove={pointerHandlers?.onPointerMove ?? onPointerMove}
      onPointerUp={pointerHandlers?.onPointerUp ?? onPointerUp}
      onPointerCancel={pointerHandlers?.onPointerCancel ?? onPointerCancel}
    >
      {/* 1.0m Arena Run-off Surround */}
      <rect
        data-testid="court-runoff"
        x={VIEWBOX.minX}
        y={VIEWBOX.minY}
        width={VIEWBOX.width}
        height={VIEWBOX.height}
        fill={palette.runoff}
      />

      {/* Full Regulation BWF Doubles Tournament Mat (6.10m x 13.40m) */}
      <rect
        data-testid="court-surface"
        x={doublesLeftX}
        y={topLeft.y}
        width={doublesRightX - doublesLeftX}
        height={courtHeightSvg}
        fill={palette.surface}
      />

      {/* Subtle Dimming over 0.46m Doubles Side Alleys so Singles Court Pops */}
      <g data-testid="doubles-alley-dimming" pointerEvents="none">
        <rect
          x={doublesLeftX}
          y={topLeft.y}
          width={topLeft.x - doublesLeftX}
          height={courtHeightSvg}
          fill={palette.alleyDim}
        />
        <rect
          x={bottomRight.x}
          y={topLeft.y}
          width={doublesRightX - bottomRight.x}
          height={courtHeightSvg}
          fill={palette.alleyDim}
        />
      </g>

      {/* Official BWF Doubles Boundary, Back Service & Short Service Alley Lines */}
      <g
        data-testid="doubles-tramlines"
        stroke={palette.lineWhite}
        strokeWidth="3.5"
        strokeOpacity={palette.doublesLineOpacity}
        fill="none"
      >
        <rect
          x={doublesLeftX}
          y={topLeft.y}
          width={doublesRightX - doublesLeftX}
          height={courtHeightSvg}
        />
        <line
          x1={doublesLeftX}
          y1={doublesBackFarY}
          x2={doublesRightX}
          y2={doublesBackFarY}
        />
        <line
          x1={doublesLeftX}
          y1={doublesBackNearY}
          x2={doublesRightX}
          y2={doublesBackNearY}
        />
        <line
          x1={doublesLeftX}
          y1={farShortServiceY}
          x2={topLeft.x}
          y2={farShortServiceY}
        />
        <line
          x1={bottomRight.x}
          y1={farShortServiceY}
          x2={doublesRightX}
          y2={farShortServiceY}
        />
        <line
          x1={doublesLeftX}
          y1={nearShortServiceY}
          x2={topLeft.x}
          y2={nearShortServiceY}
        />
        <line
          x1={bottomRight.x}
          y1={nearShortServiceY}
          x2={doublesRightX}
          y2={nearShortServiceY}
        />
      </g>

      {/* 3x3 Far-Court Tactical Zone Grid (Zones 1-9) */}
      <g data-testid="far-court-grid">
        <g
          stroke={palette.gridLine}
          strokeWidth="2.5"
          strokeDasharray="10 8"
          fill="none"
        >
          <line x1={gridCol1X} y1={topLeft.y} x2={gridCol1X} y2={netY} />
          <line x1={gridCol2X} y1={topLeft.y} x2={gridCol2X} y2={netY} />
          <line x1={topLeft.x} y1={gridRow1Y} x2={bottomRight.x} y2={gridRow1Y} />
          <line x1={topLeft.x} y1={gridRow2Y} x2={bottomRight.x} y2={gridRow2Y} />
        </g>

        {activeZoneRect && activeTargetZone !== null && (
          <rect
            data-testid="active-zone-frame"
            data-zone={activeTargetZone}
            x={activeZoneRect.x}
            y={activeZoneRect.y}
            width={activeZoneRect.width}
            height={activeZoneRect.height}
            fill="none"
            stroke={palette.activeZoneStroke}
            strokeWidth="3.5"
            pointerEvents="none"
          />
        )}

        {FAR_ZONE_LABELS.map(({ zone, xM, yM }) => {
          const pos = metersToSvg(xM, yM);
          const { line1, line2 } = getZoneLabelParts(zone, language);
          const isActiveZone = activeTargetZone === zone;
          return (
            <text
              key={zone}
              data-testid={`zone-label-${zone}`}
              data-active={isActiveZone ? 'true' : 'false'}
              x={pos.x}
              y={pos.y}
              fill={isActiveZone ? palette.zoneLabelActive : palette.zoneLabel}
              stroke={palette.zoneHalo}
              strokeWidth="3"
              strokeLinejoin="round"
              paintOrder="stroke"
              fontSize="22"
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="central"
              pointerEvents="none"
            >
              {line2 === '' ? (
                <tspan x={pos.x} dy="0">
                  {line1}
                </tspan>
              ) : (
                <>
                  <tspan x={pos.x} dy="-0.45em">
                    {line1}
                  </tspan>
                  <tspan x={pos.x} dy="1.15em">
                    {line2}
                  </tspan>
                </>
              )}
            </text>
          );
        })}
      </g>

      {/* Official BWF Singles Lines */}
      <g
        data-testid="singles-lines"
        stroke={palette.lineWhite}
        strokeWidth="4.5"
        fill="none"
      >
        <rect
          x={topLeft.x}
          y={topLeft.y}
          width={courtWidthSvg}
          height={courtHeightSvg}
        />
        <line
          x1={topLeft.x}
          y1={farShortServiceY}
          x2={bottomRight.x}
          y2={farShortServiceY}
        />
        <line
          x1={topLeft.x}
          y1={nearShortServiceY}
          x2={bottomRight.x}
          y2={nearShortServiceY}
        />
        <line x1={centerX} y1={topLeft.y} x2={centerX} y2={farShortServiceY} />
        <line
          x1={centerX}
          y1={nearShortServiceY}
          x2={centerX}
          y2={bottomRight.y}
        />
      </g>

      {/* Broadcast Net Band at y = 6.70m */}
      <g data-testid="net-line">
        <rect
          data-testid="net-mesh-band"
          x={doublesLeftX - 16}
          y={netY - 3}
          width={doublesRightX - doublesLeftX + 32}
          height="16"
          fill={palette.netMeshBand}
          pointerEvents="none"
        />
        <line
          x1={doublesLeftX - 16}
          y1={netY + 6}
          x2={doublesRightX + 16}
          y2={netY + 6}
          stroke={palette.netMeshLine}
          strokeWidth="1.5"
          strokeDasharray="8 6"
          pointerEvents="none"
        />
        <line
          x1={doublesLeftX - 16}
          y1={netY}
          x2={doublesRightX + 16}
          y2={netY}
          stroke={palette.netTape}
          strokeWidth="7"
          strokeLinecap="butt"
        />
        <circle
          cx={doublesLeftX - 18}
          cy={netY}
          r="8"
          fill={palette.netPostFill}
          stroke={palette.netPostRing}
          strokeWidth="2.5"
        />
        <circle
          cx={doublesRightX + 18}
          cy={netY}
          r="8"
          fill={palette.netPostFill}
          stroke={palette.netPostRing}
          strokeWidth="2.5"
        />
      </g>

      {/* Tactical overlays passed as children */}
      {children}

      {/* Optional Incoming Shuttle Marker (independent near-court drag) */}
      {independentShuttle && (
        <g
          data-puck="shuttle"
          data-testid="puck-shuttle"
          transform={`translate(${shuttleSvg.x}, ${shuttleSvg.y})`}
          className="cursor-grab active:cursor-grabbing"
        >
          <circle r="48" fill="transparent" pointerEvents="all" />
          <g data-testid="shuttlecock-silhouette" pointerEvents="none">
            <ellipse cx="0" cy="14" rx="11" ry="4" fill={palette.puckShadow} />
            <path
              d="M -14 -15 L 14 -15 L 8 4 L -8 4 Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <line
              x1="-6"
              y1="-13"
              x2="-3.5"
              y2="2"
              stroke="#94A3B8"
              strokeWidth="1.6"
            />
            <line
              x1="0"
              y1="-13"
              x2="0"
              y2="2"
              stroke="#94A3B8"
              strokeWidth="1.6"
            />
            <line
              x1="6"
              y1="-13"
              x2="3.5"
              y2="2"
              stroke="#94A3B8"
              strokeWidth="1.6"
            />
            <path
              d="M -8 4 A 8 8 0 0 0 8 4 Z"
              fill="#F8FAFC"
              stroke="#0F172A"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <line
              x1="-7"
              y1="4"
              x2="7"
              y2="4"
              stroke="#DC2626"
              strokeWidth="2.5"
            />
          </g>
        </g>
      )}

      {/* Opponent Position Puck (Far Court y >= 6.80m) */}
      <g
        data-puck="opponent"
        data-testid="puck-opponent"
        transform={`translate(${opponentSvg.x}, ${opponentSvg.y})`}
        className="cursor-grab active:cursor-grabbing"
      >
        <circle r="48" fill="transparent" pointerEvents="all" />
        <circle cy="3" r="28" fill={palette.puckShadow} pointerEvents="none" />
        <circle
          r="26"
          fill={palette.oppFill}
          stroke={palette.puckRing}
          strokeWidth="4.5"
        />
        <text
          y="1"
          fill={palette.oppText}
          fontSize="17"
          fontWeight="700"
          textAnchor="middle"
          dominantBaseline="central"
          pointerEvents="none"
        >
          {t('puck.opp', language)}
        </text>
      </g>

      {/* My Position Puck (Near Court y <= 6.60m) */}
      <g
        data-puck="player"
        data-testid="puck-player"
        transform={`translate(${playerSvg.x}, ${playerSvg.y})`}
        className="cursor-grab active:cursor-grabbing"
      >
        <circle r="48" fill="transparent" pointerEvents="all" />
        <circle cy="3" r="28" fill={palette.puckShadow} pointerEvents="none" />
        <circle
          r="26"
          fill={palette.meFill}
          stroke={palette.puckRing}
          strokeWidth="4.5"
        />
        <text
          y="1"
          fill={palette.meText}
          fontSize="18"
          fontWeight="700"
          textAnchor="middle"
          dominantBaseline="central"
          pointerEvents="none"
        >
          {t('puck.me', language)}
        </text>
      </g>
    </svg>
  );
}
