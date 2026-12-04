import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TacticalRecommendation } from '../types/tactical';
import { CourtOverlay } from './CourtOverlay';

function makeRecommendation(
  overrides: Partial<TacticalRecommendation> = {}
): TacticalRecommendation {
  return {
    primary: {
      rank: 1,
      stroke_code: 4,
      stroke_name: 'net shot',
      classifier_prob: 0.62,
      win_prob: 0.68,
      landing_x_m: 0.25,
      landing_y_m: 7.2,
      landing_x_norm: 0.048,
      landing_y_norm: 0.537,
      landing_zone: 1,
      has_margin_warning: true,
      is_defensive_recovery: false,
      tactical_cue: {
        en: 'Hairpin net exchange.',
        id: 'Adu net tipis.',
        ms: 'Pertarungan jaring.',
        th: 'เล่นหน้าเน็ตประชิด',
      },
    },
    alternatives: [
      {
        rank: 2,
        stroke_code: 1,
        stroke_name: 'drop',
        classifier_prob: 0.24,
        win_prob: 0.54,
        landing_x_m: 4.7,
        landing_y_m: 7.5,
        landing_x_norm: 0.907,
        landing_y_norm: 0.56,
        landing_zone: 3,
        has_margin_warning: false,
        is_defensive_recovery: false,
        tactical_cue: {
          en: 'Tight sliced drop.',
          id: 'Drop shot tipis.',
          ms: 'Pukulan junam.',
          th: 'ลูกหยอดคมๆ',
        },
      },
      {
        rank: 3,
        stroke_code: 2,
        stroke_name: 'clear',
        classifier_prob: 0.14,
        win_prob: 0.39,
        landing_x_m: 2.59,
        landing_y_m: 12.8,
        landing_x_norm: 0.5,
        landing_y_norm: 0.955,
        landing_zone: 8,
        has_margin_warning: false,
        is_defensive_recovery: true,
        tactical_cue: {
          en: 'Deep clear.',
          id: 'Lob tinggi.',
          ms: 'Lob tinggi.',
          th: 'โด่งลูกสูงลึก',
        },
      },
    ],
    active_persona: 'INA',
    differential_badge: '+15% Net Shot under INA',
    ...overrides,
  };
}

describe('CourtOverlay', () => {
  it('renders all 3 trajectory arrows and invokes onSelectRank(2) when Rank 2 is clicked', () => {
    const onSelectRank = vi.fn();
    render(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          onSelectRank={onSelectRank}
        />
      </svg>
    );

    const arrow1 = screen.getByTestId('trajectory-arrow-1');
    const arrow2 = screen.getByTestId('trajectory-arrow-2');
    const arrow3 = screen.getByTestId('trajectory-arrow-3');

    expect(arrow1).toHaveAttribute('data-active', 'true');
    expect(arrow1).toHaveAttribute('stroke-width', '3.5');
    expect(arrow1).toHaveAttribute('stroke', '#22C55E');

    expect(arrow2).toHaveAttribute('data-active', 'false');
    expect(arrow2).toHaveAttribute('stroke-width', '2');
    expect(arrow2).toHaveAttribute('stroke', '#F59E0B');

    expect(arrow3).toHaveAttribute('stroke', '#F97316');

    fireEvent.click(arrow2);
    expect(onSelectRank).toHaveBeenCalledWith(2);
  });

  it('shades active target zone at 22% opacity and renders margin warning ring when flagged', () => {
    render(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    const zone = screen.getByTestId('target-zone-highlight');
    expect(zone).toHaveAttribute('data-zone', '1');
    expect(zone).toHaveAttribute('fill-opacity', '0.22');
    expect(screen.getByTestId('target-reticle')).toBeInTheDocument();
    expect(screen.getByTestId('margin-warning-ring')).toBeInTheDocument();
    expect(screen.queryByTestId('t-point-recovery-marker')).toBeNull();
  });

  it('renders T-point recovery marker when active rank has is_defensive_recovery=true', () => {
    render(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={3}
          playerX={1.0}
          playerY={1.5}
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    const zone = screen.getByTestId('target-zone-highlight');
    expect(zone).toHaveAttribute('data-zone', '8');
    expect(screen.getByTestId('t-point-recovery-marker')).toBeInTheDocument();
    expect(screen.queryByTestId('margin-warning-ring')).toBeNull();
  });

  it('renders cobalt dashed incoming shot arrow and non-interactive midpoint pill in EN and ID when not Serve Start', () => {
    const { rerender } = render(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          opponentX={2.59}
          opponentY={10.5}
          incomingStrokeCode={2}
          language="en"
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    const incomingArrow = screen.getByTestId('incoming-shot-arrow');
    expect(incomingArrow).toHaveAttribute('stroke', '#38BDF8');
    expect(incomingArrow).toHaveAttribute('stroke-dasharray', '10 7');
    expect(incomingArrow).toHaveAttribute(
      'marker-end',
      'url(#arrowhead-incoming)'
    );
    expect(incomingArrow).toHaveAttribute('pointer-events', 'none');

    const incomingLabel = screen.getByTestId('incoming-shot-label');
    expect(incomingLabel).toHaveAttribute('pointer-events', 'none');
    expect(incomingLabel).toHaveTextContent('↓ Clear');

    rerender(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          opponentX={2.59}
          opponentY={10.5}
          incomingStrokeCode={2}
          language="id"
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    expect(screen.getByTestId('incoming-shot-label')).toHaveTextContent(
      '↓ Lob'
    );
  });

  it('hides incoming shot arrow and midpoint pill during Serve Start (incomingStrokeCode === 10)', () => {
    render(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          opponentX={2.59}
          opponentY={10.5}
          incomingStrokeCode={10}
          language="en"
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    expect(screen.queryByTestId('incoming-shot-arrow')).toBeNull();
    expect(screen.queryByTestId('incoming-shot-label')).toBeNull();
  });

  it('renders arrowheads on all 3 return arrows and static landing target rings on inactive candidates', () => {
    render(
      <svg>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    expect(screen.getByTestId('trajectory-arrow-1')).toHaveAttribute(
      'marker-end',
      'url(#arrowhead-22C55E)'
    );
    expect(screen.getByTestId('trajectory-arrow-2')).toHaveAttribute(
      'marker-end',
      'url(#arrowhead-F59E0B)'
    );
    expect(screen.getByTestId('trajectory-arrow-3')).toHaveAttribute(
      'marker-end',
      'url(#arrowhead-F97316)'
    );

    expect(screen.queryByTestId('target-ring-1')).toBeNull();
    expect(screen.getByTestId('target-ring-2')).toBeInTheDocument();
    expect(screen.getByTestId('target-ring-3')).toBeInTheDocument();
  });

  it('renders 3 localized tappable return pill badges with accessible attributes in EN, ID, and TH', () => {
    const rec = makeRecommendation({
      primary: {
        ...makeRecommendation().primary,
        stroke_code: 0,
        stroke_name: 'smash',
        win_prob: 0.72,
      },
    });

    const { rerender } = render(
      <svg>
        <CourtOverlay
          recommendation={rec}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          language="en"
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    const pill1 = screen.getByTestId('return-pill-1');
    const pill2 = screen.getByTestId('return-pill-2');
    const pill3 = screen.getByTestId('return-pill-3');

    expect(pill1).toHaveTextContent('#1 Smash · 72%');
    expect(pill1).toHaveAttribute('role', 'button');
    expect(pill1).toHaveAttribute('aria-pressed', 'true');
    expect(pill1).toHaveAttribute('tabindex', '0');

    expect(pill2).toHaveTextContent('#2 Drop · 54%');
    expect(pill2).toHaveAttribute('aria-pressed', 'false');

    expect(pill3).toHaveTextContent('#3 Clear · 39%');
    expect(pill3).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <svg>
        <CourtOverlay
          recommendation={rec}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          language="id"
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    expect(screen.getByTestId('return-pill-1')).toHaveTextContent(
      '#1 Smes · 72%'
    );
    expect(screen.getByTestId('return-pill-2')).toHaveTextContent(
      '#2 Dropshot · 54%'
    );
    expect(screen.getByTestId('return-pill-3')).toHaveTextContent(
      '#3 Lob · 39%'
    );

    rerender(
      <svg>
        <CourtOverlay
          recommendation={rec}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          language="th"
          onSelectRank={vi.fn()}
        />
      </svg>
    );

    expect(screen.getByTestId('return-pill-1')).toHaveTextContent(
      '#1 ตบ · 72%'
    );
    expect(screen.getByTestId('return-pill-2')).toHaveTextContent(
      '#2 หยอด · 54%'
    );
    expect(screen.getByTestId('return-pill-3')).toHaveTextContent(
      '#3 เคลียร์ · 39%'
    );
  });

  it('selects rank on pill click or Enter/Space and stops pointerDown propagation to prevent puck dragging', () => {
    const onSelectRank = vi.fn();
    const onSvgPointerDown = vi.fn();

    render(
      <svg onPointerDown={onSvgPointerDown}>
        <CourtOverlay
          recommendation={makeRecommendation()}
          activeRank={1}
          playerX={2.59}
          playerY={3.35}
          onSelectRank={onSelectRank}
        />
      </svg>
    );

    const pill2 = screen.getByTestId('return-pill-2');
    const pill3 = screen.getByTestId('return-pill-3');

    fireEvent.pointerDown(pill2);
    expect(onSvgPointerDown).not.toHaveBeenCalled();

    fireEvent.click(pill2);
    expect(onSelectRank).toHaveBeenCalledWith(2);

    fireEvent.keyDown(pill3, { key: 'Enter' });
    expect(onSelectRank).toHaveBeenCalledWith(3);

    fireEvent.keyDown(pill2, { key: ' ' });
    expect(onSelectRank).toHaveBeenCalledWith(2);
    expect(onSelectRank).toHaveBeenCalledTimes(3);
  });
});
