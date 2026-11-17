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
});
