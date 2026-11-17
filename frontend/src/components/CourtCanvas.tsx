import type { PointerEventHandler, ReactNode, Ref } from 'react';
import type { CourtTheme } from '../types/tactical';
import { COURT, VIEWBOX, metersToSvg } from '../utils/courtGeometry';

export interface CourtCanvasProps {
  theme?: CourtTheme;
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
  children,
  svgRef,
  className = '',
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: CourtCanvasProps) {
  const palette = THEME_PALETTE[theme];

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
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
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

      {/* Interactive markers and tactical overlays */}
      {children}
    </svg>
  );
}
