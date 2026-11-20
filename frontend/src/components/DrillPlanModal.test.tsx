import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WeaknessProfile } from '../drills/weaknessProfiler';
import { DrillPlanModal } from './DrillPlanModal';

const SAMPLE_PROFILE: WeaknessProfile = {
  version: 2,
  totalLogged: 7,
  counts: {
    '3:9': 4,
    '1:1': 3,
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('DrillPlanModal', () => {
  it('returns null when closed and renders weakness summary + week selector when open', () => {
    const { rerender } = render(
      <DrillPlanModal
        isOpen={false}
        profile={SAMPLE_PROFILE}
        language="en"
        onClose={vi.fn()}
        onResetProfile={vi.fn()}
        onStartDrillMode={vi.fn()}
      />
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(
      <DrillPlanModal
        isOpen={true}
        profile={SAMPLE_PROFILE}
        language="en"
        onClose={vi.fn()}
        onResetProfile={vi.fn()}
        onStartDrillMode={vi.fn()}
      />
    );
    expect(
      screen.getByRole('dialog', { name: /personalized drill plan/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/7 logged/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2 Weeks' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 Weeks' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '4 Weeks' })).toBeInTheDocument();
  });

  it('updates rendered weekly drill cards when switching between 2, 3, and 4 weeks', () => {
    render(
      <DrillPlanModal
        isOpen={true}
        profile={SAMPLE_PROFILE}
        language="en"
        onClose={vi.fn()}
        onResetProfile={vi.fn()}
        onStartDrillMode={vi.fn()}
      />
    );

    // Default 3 weeks
    expect(screen.getByText('Week 3')).toBeInTheDocument();
    expect(screen.queryByText('Week 4')).toBeNull();

    // Switch to 4 weeks
    fireEvent.click(screen.getByRole('button', { name: '4 Weeks' }));
    expect(screen.getByText('Week 4')).toBeInTheDocument();
    expect(screen.getAllByText(/24 shuttles/i).length).toBeGreaterThan(0);

    // Switch to 2 weeks
    fireEvent.click(screen.getByRole('button', { name: '2 Weeks' }));
    expect(screen.queryByText('Week 3')).toBeNull();
    expect(screen.getByText('Week 2')).toBeInTheDocument();
  });

  it('invokes onResetProfile and onStartDrillMode with targetStrokeCode and audioCallout', () => {
    const onResetProfile = vi.fn();
    const onStartDrillMode = vi.fn();

    render(
      <DrillPlanModal
        isOpen={true}
        profile={SAMPLE_PROFILE}
        language="en"
        onClose={vi.fn()}
        onResetProfile={onResetProfile}
        onStartDrillMode={onStartDrillMode}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /reset profile/i }));
    expect(onResetProfile).toHaveBeenCalledTimes(1);

    const startButtons = screen.getAllByRole('button', {
      name: /start in drill mode/i,
    });
    expect(startButtons.length).toBeGreaterThan(0);
    expect(screen.queryByText(/AUDIO-01/i)).toBeNull();
    expect(screen.getAllByText(/Voice Cue:/i).length).toBeGreaterThan(0);

    fireEvent.click(startButtons[0]);
    expect(onStartDrillMode).toHaveBeenCalledWith(3, 'Flat drive rally');
  });
});
