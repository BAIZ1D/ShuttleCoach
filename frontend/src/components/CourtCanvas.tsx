import type { PointerEventHandler, ReactNode, Ref } from 'react';
import { T_POINTS } from '../config/policyConfig';
import type { CourtPointerHandlers } from '../hooks/useCourtPointers';
import type { CourtTheme, TacticalQuery } from '../types/tactical';
import { COURT, VIEWBOX, metersToSvg } from '../utils/courtGeometry';

export interface CourtCanvasProps {
  theme?: CourtTheme;
  query?: TacticalQuery;
  independentShuttle?: boolean;
  pointerHandlers?: CourtPointerHandlers;
  onOpenStrokeWheel?: () => void;
  children?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
}

const THEME_PALETTE: Record<
  CourtTheme,
  { runoff: string; surface: string; net: string }
> = {
  green: {
    runoff: '#14532D',
    surface: '#1B6B3A',
    net: '#FFFFFF',
  },
  dark: {
    runoff: '#020617',
    surface: '#0F172A',
    net: '#E2E8F0',
  },
};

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

export function CourtCanvas({
  theme = 'green',
  query,
  independentShuttle = false,
  pointerHandlers,
  onOpenStrokeWheel,
  children,
  svgRef,
  className = '',
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: CourtCanvasProps) {
  const palette = THEME_PALETTE[theme];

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

  return (
    <svg
      ref={svgRef}
      viewBox={VIEWBOX.string}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Badminton singles tactical court"
      data-theme={theme}
      style={{ touchAction: 'none' }}
      className={`w-full h-full select-none touch-none ${className}`}
      onPointerDown={pointerHandlers?.onPointerDown ?? onPointerDown}
      onPointerMove={pointerHandlers?.onPointerMove ?? onPointerMove}
      onPointerUp={pointerHandlers?.onPointerUp ?? onPointerUp}
      onPointerCancel={pointerHandlers?.onPointerCancel ?? onPointerCancel}
    >
      {/* 1.0m Run-off Perimeter */}
      <rect
        data-testid="court-runoff"
        x={VIEWBOX.minX}
        y={VIEWBOX.minY}
        width={VIEWBOX.width}
        height={VIEWBOX.height}
        fill={palette.runoff}
      />

      {/* Official BWF Singles Court Surface (5.18m x 13.40m) */}
      <rect
        data-testid="court-surface"
        x={topLeft.x}
        y={topLeft.y}
        width={courtWidthSvg}
        height={courtHeightSvg}
        fill={palette.surface}
      />

      {/* Faint Doubles Tramlines (0.46m side alleys + 0.76m back doubles service lines) */}
      <g
        data-testid="doubles-tramlines"
        stroke="rgba(255, 255, 255, 0.25)"
        strokeWidth="2.5"
        strokeDasharray="12 10"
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
      </g>

      {/* Faint 3x3 Far-Court Target Grid (Zones 1-9) */}
      <g data-testid="far-court-grid">
        <g
          stroke="rgba(255, 255, 255, 0.18)"
          strokeWidth="2"
          strokeDasharray="10 10"
          fill="none"
        >
          <line x1={gridCol1X} y1={topLeft.y} x2={gridCol1X} y2={netY} />
          <line x1={gridCol2X} y1={topLeft.y} x2={gridCol2X} y2={netY} />
          <line x1={topLeft.x} y1={gridRow1Y} x2={bottomRight.x} y2={gridRow1Y} />
          <line x1={topLeft.x} y1={gridRow2Y} x2={bottomRight.x} y2={gridRow2Y} />
        </g>
        {FAR_ZONE_LABELS.map(({ zone, xM, yM }) => {
          const pos = metersToSvg(xM, yM);
          return (
            <text
              key={zone}
              x={pos.x}
              y={pos.y}
              fill="rgba(255, 255, 255, 0.28)"
              fontSize="28"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="central"
              pointerEvents="none"
            >
              {zone}
            </text>
          );
        })}
      </g>

      {/* Official BWF Singles Lines */}
      <g
        data-testid="singles-lines"
        stroke="#FFFFFF"
        strokeWidth="4"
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

      {/* Center Net Line at y = 6.70m */}
      <g data-testid="net-line">
        <line
          x1={doublesLeftX - 14}
          y1={netY}
          x2={doublesRightX + 14}
          y2={netY}
          stroke={palette.net}
          strokeWidth="6"
        />
        <circle cx={doublesLeftX - 14} cy={netY} r="7" fill={palette.net} />
        <circle cx={doublesRightX + 14} cy={netY} r="7" fill={palette.net} />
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
          <polygon
            points="0,-18 16,0 0,18 -16,0"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="4"
          />
          <circle r="4" fill="#0F172A" />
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
        <circle
          r="26"
          fill="#0F172A"
          stroke="#38BDF8"
          strokeWidth="5"
        />
        <text
          y="1"
          fill="#FFFFFF"
          fontSize="18"
          fontWeight="600"
          textAnchor="middle"
          dominantBaseline="central"
          pointerEvents="none"
        >
          Opp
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
        <circle
          r="30"
          fill="none"
          stroke="#FACC15"
          strokeOpacity="0.35"
          strokeWidth="4"
        />
        <circle
          r="24"
          fill="#0F172A"
          stroke="#FACC15"
          strokeWidth="5"
        />
        <text
          y="1"
          fill="#FACC15"
          fontSize="18"
          fontWeight="600"
          textAnchor="middle"
          dominantBaseline="central"
          pointerEvents="none"
        >
          Me
        </text>
      </g>

      {/* Near-court stroke wheel trigger pill */}
      {onOpenStrokeWheel && (
        <g
          data-testid="court-stroke-trigger"
          transform={`translate(${metersToSvg(0.9, -0.55).x}, ${metersToSvg(0.9, -0.55).y})`}
          className="cursor-pointer"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpenStrokeWheel();
          }}
        >
          <rect
            x="-96"
            y="-48"
            width="192"
            height="96"
            rx="48"
            fill="transparent"
            pointerEvents="all"
          />
          <rect
            x="-84"
            y="-28"
            width="168"
            height="56"
            rx="28"
            fill="#0F172A"
            fillOpacity="0.92"
            stroke="#FACC15"
            strokeWidth="3"
          />
          <text
            y="1"
            fill="#FACC15"
            fontSize="20"
            fontWeight="600"
            textAnchor="middle"
            dominantBaseline="central"
            pointerEvents="none"
          >
            Change Shot
          </text>
        </g>
      )}
    </svg>
  );
}
