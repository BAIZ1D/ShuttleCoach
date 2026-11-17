import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TopCornerControls } from './TopCornerControls';

describe('TopCornerControls', () => {
  it('renders status-dot on Settings button reflecting all 4 offline states', () => {
    const onSelectPersona = vi.fn();
    const onOpenSettings = vi.fn();

    const { rerender } = render(
      <TopCornerControls
        persona="Neutral"
        offlineState="warming"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );

    const dot = screen.getByTestId('status-dot');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveAttribute('data-status', 'warming');
    expect(dot.className).toContain('bg-amber-400');

    rerender(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'data-status',
      'ready'
    );
    expect(screen.getByTestId('status-dot').className).toContain(
      'bg-emerald-400'
    );

    rerender(
      <TopCornerControls
        persona="MAS"
        offlineState="offline"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'data-status',
      'offline'
    );
    expect(screen.getByTestId('status-dot').className).toContain(
      'bg-emerald-400'
    );

    rerender(
      <TopCornerControls
        persona="THA"
        offlineState="preview"
        onSelectPersona={onSelectPersona}
        onOpenSettings={onOpenSettings}
      />
    );
    expect(screen.getByTestId('status-dot')).toHaveAttribute(
      'data-status',
      'preview'
    );
    expect(screen.getByTestId('status-dot').className).toContain(
      'bg-slate-400'
    );

    fireEvent.click(screen.getByLabelText('Open Settings'));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
