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

  it('renders a normal-flow Row 1 header with safe-area top padding and zero fixed positioning', () => {
    render(
      <TopCornerControls
        persona="Neutral"
        offlineState="ready"
        onSelectPersona={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    const header = screen.getByRole('banner');
    expect(header.tagName).toBe('HEADER');
    expect(header.className).toContain('shrink-0');
    expect(header.className).toContain('z-10');
    expect(header.className).toContain('pt-[max(0.75rem,env(safe-area-inset-top))]');
    expect(header.className).not.toContain('fixed');

    for (const persona of ['Neutral', 'INA', 'MAS', 'THA']) {
      expect(screen.getByTestId(`persona-pill-${persona}`)).toBeInTheDocument();
    }

    const settingsBtn = screen.getByLabelText('Open Settings');
    expect(settingsBtn.className).toContain('min-h-[48px]');
    expect(settingsBtn.className).toContain('min-w-[48px]');
  });

  it('renders Warm-Neutral Light chrome in Green theme and Matte Broadcast Slate in Dark theme with zero #FACC15', () => {
    const { container, rerender } = render(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        theme="green"
        onSelectPersona={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    const personaGroup = screen.getByRole('group', {
      name: 'Regional tactical persona',
    });
    expect(personaGroup.className).toContain('bg-stone-50/95');
    expect(screen.getByTestId('persona-pill-INA').className).toContain(
      'bg-emerald-700'
    );
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <TopCornerControls
        persona="INA"
        offlineState="ready"
        theme="dark"
        onSelectPersona={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    expect(personaGroup.className).toContain('bg-slate-900/95');
    expect(screen.getByTestId('persona-pill-INA').className).toContain(
      'bg-emerald-600'
    );
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
