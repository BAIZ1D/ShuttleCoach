import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TacticalRecommendation } from '../types/tactical';
import { CoachingPeekBar } from './CoachingPeekBar';

function makeRecommendation(): TacticalRecommendation {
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
      is_defensive_recovery: true,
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
  };
}

describe('CoachingPeekBar', () => {
  it('renders 64px collapsed bar with active stroke, win-prob %, and cue', () => {
    render(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    const peek = screen.getByTestId('coaching-peek-bar');
    expect(peek).toBeInTheDocument();
    expect(screen.getByText('net shot')).toBeInTheDocument();
    expect(screen.getByText('68%')).toBeInTheDocument();
    expect(screen.getByText('Hairpin net exchange.')).toBeInTheDocument();
  });

  it('expands to show all 3 ranked candidates, persona differential, and margin/recovery badges', () => {
    const onSelectRank = vi.fn();
    render(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={true}
        onToggleExpand={vi.fn()}
        onSelectRank={onSelectRank}
      />
    );

    expect(screen.getByText('+15% Net Shot under INA')).toBeInTheDocument();
    expect(screen.getByText('Tight Line Margin')).toBeInTheDocument();
    expect(screen.getByText('Recover to T-Point')).toBeInTheDocument();

    const rank2Button = screen.getByTestId('candidate-card-2');
    expect(rank2Button).toBeInTheDocument();
    expect(screen.getByTestId('candidate-card-3')).toBeInTheDocument();

    fireEvent.click(rank2Button);
    expect(onSelectRank).toHaveBeenCalledWith(2);
  });

  it('switches cue text instantaneously when language changes to id, ms, or th', () => {
    const rec = makeRecommendation();
    const { rerender } = render(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="id"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(screen.getByText('Adu net tipis.')).toBeInTheDocument();

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="ms"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(screen.getByText('Pertarungan jaring.')).toBeInTheDocument();

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="th"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(screen.getByText('เล่นหน้าเน็ตประชิด')).toBeInTheDocument();
  });

  it('displays compact latency pill and offline status in expanded drawer only', () => {
    const rec = makeRecommendation();
    const { rerender } = render(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="en"
        isExpanded={false}
        offlineState="ready"
        latencyMs={18.2}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    expect(
      screen.queryByTestId('inference-latency-pill')
    ).not.toBeInTheDocument();

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="en"
        isExpanded={true}
        offlineState="ready"
        latencyMs={18.2}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    const pill = screen.getByTestId('inference-latency-pill');
    expect(pill).toHaveTextContent('Offline Ready');
    expect(pill).toHaveTextContent('18 ms');
  });
});
