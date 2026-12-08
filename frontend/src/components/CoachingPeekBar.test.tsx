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
    differential_badge: '+15% Net Shot (Indonesia style)',
    differential_meta: {
      delta_pct: 15,
      stroke_code: 4,
      persona: 'INA',
    },
  };
}

describe('CoachingPeekBar', () => {
  it('renders 64px collapsed bar with active localized stroke, win-prob %, and cue', () => {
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
    expect(screen.getByText('Net Shot')).toBeInTheDocument();
    expect(screen.getByText('68%')).toBeInTheDocument();
    expect(screen.getByText('Hairpin net exchange.')).toBeInTheDocument();
  });

  it('expands to show all 3 ranked candidates with Pro Pick / Win metrics, localized differential badge, and margin/recovery badges', () => {
    const onSelectRank = vi.fn();
    const { container } = render(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={true}
        onToggleExpand={vi.fn()}
        onSelectRank={onSelectRank}
      />
    );

    expect(
      screen.getByText('+15% Net Shot (Indonesia style)')
    ).toBeInTheDocument();
    expect(screen.getByText('Tight Line Margin')).toBeInTheDocument();
    expect(screen.getByText('Recover to T-Point')).toBeInTheDocument();
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent(
      'Pro Pick 62%'
    );
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent('Win 68%');
    expect(container.textContent).not.toContain('Shot 62%');
    expect(container.textContent).not.toMatch(/\bINA\b/);

    const rank2Button = screen.getByTestId('candidate-card-2');
    expect(rank2Button).toBeInTheDocument();
    expect(screen.getByTestId('candidate-card-3')).toBeInTheDocument();

    fireEvent.click(rank2Button);
    expect(onSelectRank).toHaveBeenCalledWith(2);
  });

  it('switches cue text, stroke names, metrics, and differential badge instantaneously across id, ms, and th', () => {
    const rec = makeRecommendation();
    const { rerender } = render(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="id"
        isExpanded={true}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(screen.getAllByText('Adu net tipis.').length).toBeGreaterThan(0);
    expect(
      screen.getByText('+15% Netting (gaya Indonesia)')
    ).toBeInTheDocument();
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent('Netting');
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent(
      'Pilihan Pro 62%'
    );
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent(
      'Menang 68%'
    );

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="ms"
        isExpanded={true}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(screen.getAllByText('Pertarungan jaring.').length).toBeGreaterThan(
      0
    );
    expect(
      screen.getByText('+15% Jaring (gaya Indonesia)')
    ).toBeInTheDocument();
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent('Jaring');

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="th"
        isExpanded={true}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(screen.getAllByText('เล่นหน้าเน็ตประชิด').length).toBeGreaterThan(0);
    expect(
      screen.getByText('+15% หน้าเน็ต (สไตล์อินโดนีเซีย)')
    ).toBeInTheDocument();
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent(
      'โปรเลือก 62%'
    );
    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent(
      'โอกาสชนะ 68%'
    );
  });

  it('omits Quick Coach / latency pill clutter in both collapsed and expanded states and hides alert strip when no tactical notes exist', () => {
    const rec = makeRecommendation();
    const { container, rerender } = render(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="en"
        isExpanded={false}
        offlineState="preview"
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
        offlineState="preview"
        latencyMs={18.2}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    expect(
      screen.queryByTestId('inference-latency-pill')
    ).not.toBeInTheDocument();
    expect(container.textContent).not.toContain('Quick Coach');
    expect(container.textContent).not.toContain('18 ms');
    expect(screen.getByTestId('tactical-alert-strip')).toBeInTheDocument();

    const plainRec: TacticalRecommendation = {
      ...rec,
      primary: {
        ...rec.primary,
        has_margin_warning: false,
        is_defensive_recovery: false,
      },
      differential_badge: null,
      differential_meta: null,
    };

    rerender(
      <CoachingPeekBar
        recommendation={plainRec}
        activeRank={1}
        language="en"
        isExpanded={true}
        offlineState="ready"
        latencyMs={12.0}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    expect(
      screen.queryByTestId('tactical-alert-strip')
    ).not.toBeInTheDocument();
  });

  it('renders empty and collapsed states in Row 4 normal flex flow with safe-area bottom padding', () => {
    const { rerender } = render(
      <CoachingPeekBar
        recommendation={null}
        activeRank={1}
        language="en"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    const emptyBar = screen.getByTestId('coaching-peek-bar');
    expect(emptyBar.className).toContain('shrink-0');
    expect(emptyBar.className).toContain('z-20');
    expect(emptyBar.className).toContain('pb-[env(safe-area-inset-bottom)]');
    expect(emptyBar.className).not.toContain('fixed');
    expect(
      screen.getByText('Tap court to position players')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Drag Me (near court) and Opp (far court), or tap any zone to get instant shot advice.'
      )
    ).toBeInTheDocument();

    rerender(
      <CoachingPeekBar
        recommendation={null}
        activeRank={1}
        language="id"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );
    expect(
      screen.getByText('Ketuk lapangan untuk atur posisi pemain')
    ).toBeInTheDocument();

    rerender(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={false}
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    const collapsedBar = screen.getByTestId('coaching-peek-bar');
    expect(collapsedBar.className).toContain('shrink-0');
    expect(collapsedBar.className).toContain('z-20');
    expect(collapsedBar.className).toContain('pb-[env(safe-area-inset-bottom)]');
    expect(collapsedBar.className).not.toContain('fixed');
  });

  it('isolates swipe gestures to coaching-drag-handle so scrolling drawer content never collapses the sheet', () => {
    const dispatchPointer = (
      target: Element,
      type: 'pointerdown' | 'pointerup',
      clientY: number
    ) => {
      fireEvent(target, new MouseEvent(type, { bubbles: true, clientY }));
    };

    const onToggleExpand = vi.fn();
    const { rerender } = render(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={false}
        onToggleExpand={onToggleExpand}
        onSelectRank={vi.fn()}
      />
    );

    const collapsedHandle = screen.getByTestId('coaching-drag-handle');
    expect(collapsedHandle.className).toContain('touch-none');
    dispatchPointer(collapsedHandle, 'pointerdown', 200);
    dispatchPointer(collapsedHandle, 'pointerup', 150);
    expect(onToggleExpand).toHaveBeenCalledTimes(1);

    onToggleExpand.mockClear();
    rerender(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={true}
        onToggleExpand={onToggleExpand}
        onSelectRank={vi.fn()}
      />
    );

    // Swiping down inside scrollable content must NOT collapse the sheet
    const drawerContent = screen.getByTestId('coaching-drawer-content');
    dispatchPointer(drawerContent, 'pointerdown', 100);
    dispatchPointer(drawerContent, 'pointerup', 220);
    expect(onToggleExpand).not.toHaveBeenCalled();

    // Swiping down on the dedicated drag handle DOES collapse the sheet
    const expandedHandle = screen.getByTestId('coaching-drag-handle');
    dispatchPointer(expandedHandle, 'pointerdown', 100);
    dispatchPointer(expandedHandle, 'pointerup', 160);
    expect(onToggleExpand).toHaveBeenCalledTimes(1);
  });

  it('renders z-30 overlay sheet and tap-outside scrim while keeping Row 4 bar mounted and keeping sheet open on candidate tap', () => {
    const onToggleExpand = vi.fn();
    const onSelectRank = vi.fn();
    render(
      <CoachingPeekBar
        recommendation={makeRecommendation()}
        activeRank={1}
        language="en"
        isExpanded={true}
        onToggleExpand={onToggleExpand}
        onSelectRank={onSelectRank}
      />
    );

    // Row 4 bar stays mounted underneath in normal flex flow (prevents court jump)
    const baseBar = screen.getByTestId('coaching-peek-bar');
    expect(baseBar).toBeInTheDocument();
    expect(baseBar.className).not.toContain('fixed');

    // z-30 scrim + expanded overlay sheet
    const scrim = screen.getByTestId('coaching-drawer-scrim');
    expect(scrim.className).toContain('fixed');
    expect(scrim.className).toContain('z-30');

    const overlaySheet = screen.getByRole('region', {
      name: 'Expanded coaching recommendations',
    });
    expect(overlaySheet.className).toContain('fixed');
    expect(overlaySheet.className).toContain('z-30');

    // Tapping candidate cards updates rank and keeps sheet open
    fireEvent.click(screen.getByTestId('candidate-card-1'));
    fireEvent.click(screen.getByTestId('candidate-card-2'));
    fireEvent.click(screen.getByTestId('candidate-card-3'));
    expect(onSelectRank).toHaveBeenNthCalledWith(1, 1);
    expect(onSelectRank).toHaveBeenNthCalledWith(2, 2);
    expect(onSelectRank).toHaveBeenNthCalledWith(3, 3);
    expect(onToggleExpand).not.toHaveBeenCalled();

    // Clicking scrim collapses the sheet
    fireEvent.click(scrim);
    expect(onToggleExpand).toHaveBeenCalledTimes(1);
  });

  it('displays plain-language zone names instead of Zone 1-9 and themes Green/Dark chrome with zero #FACC15', () => {
    const rec = makeRecommendation();
    const { container, rerender } = render(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="en"
        isExpanded={false}
        offlineState="ready"
        theme="green"
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    const collapsedBar = screen.getByTestId('coaching-peek-bar');
    expect(collapsedBar.className).toContain('bg-stone-50/95');
    expect(screen.getByText('Front Left')).toBeInTheDocument();
    expect(screen.queryByText('Zone 1')).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="en"
        isExpanded={true}
        offlineState="ready"
        theme="green"
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    expect(screen.getByTestId('candidate-card-1')).toHaveTextContent(
      'Front Left'
    );
    expect(screen.getByTestId('candidate-card-2')).toHaveTextContent(
      'Front Right'
    );
    expect(screen.getByTestId('candidate-card-3')).toHaveTextContent(
      'Back Center'
    );
    expect(screen.queryByText(/Zone \d/)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('inference-latency-pill')
    ).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <CoachingPeekBar
        recommendation={rec}
        activeRank={1}
        language="en"
        isExpanded={true}
        offlineState="ready"
        theme="dark"
        onToggleExpand={vi.fn()}
        onSelectRank={vi.fn()}
      />
    );

    expect(screen.getByTestId('coaching-peek-bar').className).toContain(
      'bg-slate-900/95'
    );
    expect(
      screen.getByRole('region', { name: 'Expanded coaching recommendations' })
        .className
    ).toContain('bg-slate-900/95');
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
