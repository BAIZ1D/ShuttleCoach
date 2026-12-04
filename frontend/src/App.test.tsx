import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('App 4-row 100dvh mobile shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  it('renders the 4 ordered shell rows inside h-[100dvh] flex-col main container', () => {
    render(<App />);

    const main = screen.getByRole('main');
    expect(main.className).toContain('h-[100dvh]');
    expect(main.className).toContain('w-full');
    expect(main.className).toContain('overflow-hidden');
    expect(main.className).toContain('flex');
    expect(main.className).toContain('flex-col');

    const header = screen.getByRole('banner');
    const mediaDockSlot = screen.getByTestId('media-dock-slot');
    const courtStage = screen.getByTestId('court-stage');
    const actionStrip = screen.getByTestId('court-action-strip');
    const peekBar = screen.getByTestId('coaching-peek-bar');

    expect(courtStage.className).toContain('flex-1');
    expect(courtStage.className).toContain('min-h-0');

    // Verify strict vertical DOM order: Row 1 -> Row 2 -> Row 3 -> Row 4
    expect(
      header.compareDocumentPosition(mediaDockSlot) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      mediaDockSlot.compareDocumentPosition(courtStage) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      courtStage.compareDocumentPosition(actionStrip) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      actionStrip.compareDocumentPosition(peekBar) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('has exactly one Change Shot trigger, zero court-stroke-trigger, zero AUDIO-01, and zero staging handshake controls', () => {
    const { container } = render(<App />);

    const changeShotButtons = screen.getAllByRole('button', {
      name: /change shot/i,
    });
    expect(changeShotButtons).toHaveLength(1);
    expect(screen.queryByTestId('court-stroke-trigger')).toBeNull();
    expect(container.textContent).not.toContain('AUDIO-01');

    // Open SettingsDrawer and verify developer-only handshake control does not exist
    fireEvent.click(screen.getByLabelText('Open Settings'));
    expect(
      screen.queryByText(/Test v2 Staging Handshake/i)
    ).not.toBeInTheDocument();
    expect(container.textContent).not.toContain('AUDIO-01');
  });

  it('renders Change Shot pill and compact Reset Rally button in court-action-strip and opens RadialStrokeWheel', () => {
    render(<App />);

    const strip = screen.getByTestId('court-action-strip');
    const changeShotBtn = within(strip).getByRole('button', {
      name: /change shot/i,
    });
    expect(changeShotBtn.className).toContain('min-h-[48px]');
    expect(changeShotBtn.textContent?.toLowerCase()).toContain('clear');

    const resetBtn = within(strip).getByRole('button', {
      name: 'Reset Rally',
    });
    expect(resetBtn.className).toContain('min-h-[48px]');
    expect(resetBtn.className).toContain('min-w-[48px]');

    // Clicking the action-strip pill opens RadialStrokeWheel bottom sheet
    fireEvent.click(changeShotBtn);
    expect(
      screen.getByRole('dialog', { name: /select incoming stroke/i })
    ).toBeInTheDocument();
  });

  it('renders BWF Broadcast Arena Green theme by default and switches cohesively to High-Contrast Dark', () => {
    const { container } = render(<App />);

    const main = screen.getByRole('main');
    expect(main.className).toContain('bg-[#1E293B]');
    expect(screen.getByTestId('court-surface')).toHaveAttribute(
      'fill',
      '#0D6E5B'
    );

    const actionStrip = screen.getByTestId('court-action-strip');
    const changeShotBtn = within(actionStrip).getByRole('button', {
      name: /change shot/i,
    });
    expect(changeShotBtn.className).toContain('bg-stone-50/95');

    const peekBar = screen.getByTestId('coaching-peek-bar');
    expect(peekBar.className).toContain('bg-stone-50/95');

    // Plain-language zone labels rendered on the court SVG and zero #FACC15 in shell
    expect(screen.getByTestId('zone-label-1').textContent).toBe('FrontLeft');
    expect(screen.getByTestId('zone-label-9').textContent).toBe('BackRight');
    expect(container.innerHTML).not.toContain('#FACC15');

    // Switch to High-Contrast Dark inside SettingsDrawer
    fireEvent.click(screen.getByLabelText('Open Settings'));
    fireEvent.click(
      screen.getByRole('button', { name: /high-contrast dark/i })
    );

    expect(main.className).toContain('bg-[#020617]');
    expect(screen.getByTestId('court-surface')).toHaveAttribute(
      'fill',
      '#0A3D36'
    );
    expect(peekBar.className).toContain('bg-slate-900/95');
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
