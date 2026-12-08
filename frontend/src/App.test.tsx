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

  it('has inline quick shot strip, pinned All sheet trigger, zero court-stroke-trigger, zero AUDIO-01, and zero staging handshake controls', () => {
    const { container } = render(<App />);

    const inlineStrip = screen.getByTestId('inline-shot-strip');
    expect(within(inlineStrip).getAllByRole('button')).toHaveLength(11);
    expect(screen.getByTestId('open-shot-sheet-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('court-stroke-trigger')).toBeNull();
    expect(container.textContent).not.toContain('AUDIO-01');

    // Open SettingsDrawer and verify developer-only handshake control does not exist
    fireEvent.click(screen.getByLabelText(/open settings/i));
    expect(
      screen.queryByText(/Test v2 Staging Handshake/i)
    ).not.toBeInTheDocument();
    expect(container.textContent).not.toContain('AUDIO-01');
  });

  it('supports one-tap inline shot selection without opening RadialStrokeWheel and opens full sheet via All button', async () => {
    render(<App />);

    const strip = screen.getByTestId('court-action-strip');
    const inlineStrip = within(strip).getByTestId('inline-shot-strip');
    expect(within(inlineStrip).getAllByRole('button')).toHaveLength(11);

    // Default incoming shot is Clear (code 2)
    expect(screen.getByTestId('inline-shot-chip-2')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // One-tap Smash (code 0) updates incoming-shot-label immediately WITHOUT opening stroke-sheet-panel
    fireEvent.click(screen.getByTestId('inline-shot-chip-0'));
    expect(screen.queryByTestId('stroke-sheet-panel')).toBeNull();
    expect(screen.getByTestId('inline-shot-chip-0')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(await screen.findByTestId('incoming-shot-label')).toHaveTextContent(
      /↓ Smash/
    );

    // Pinned "All" button opens RadialStrokeWheel and syncs selection back to inline chip
    const openSheetBtn = within(strip).getByTestId('open-shot-sheet-btn');
    expect(openSheetBtn.className).toContain('min-h-[44px]');
    expect(openSheetBtn.className).toContain('min-w-[44px]');
    fireEvent.click(openSheetBtn);

    expect(screen.getByTestId('stroke-sheet-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('stroke-option-4'));
    expect(screen.queryByTestId('stroke-sheet-panel')).toBeNull();
    expect(screen.getByTestId('inline-shot-chip-4')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByTestId('incoming-shot-label')).toHaveTextContent(
      /↓ Net Shot/
    );

    // Pinned Reset Rally button meets 44x44 touch target and resets rally cleanly
    const resetBtn = within(strip).getByTestId('reset-rally-btn');
    expect(resetBtn.className).toContain('min-h-[44px]');
    expect(resetBtn.className).toContain('min-w-[44px]');
    fireEvent.click(resetBtn);
    expect(screen.getByTestId('inline-shot-chip-2')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('renders BWF Broadcast Arena Green theme by default and switches cohesively to Broadcast Dark', () => {
    const { container } = render(<App />);

    const main = screen.getByRole('main');
    expect(main.className).toContain('bg-[#1E293B]');
    expect(screen.getByTestId('court-surface')).toHaveAttribute(
      'fill',
      '#0D6E5B'
    );

    const actionStrip = screen.getByTestId('court-action-strip');
    const openSheetBtn = within(actionStrip).getByTestId('open-shot-sheet-btn');
    expect(openSheetBtn.className).toContain('bg-stone-50/95');

    const peekBar = screen.getByTestId('coaching-peek-bar');
    expect(peekBar.className).toContain('bg-stone-50/95');

    // Plain-language zone labels rendered on the court SVG and zero #FACC15 in shell
    expect(screen.getByTestId('zone-label-1').textContent).toBe('FrontLeft');
    expect(screen.getByTestId('zone-label-9').textContent).toBe('BackRight');
    expect(container.innerHTML).not.toContain('#FACC15');

    // Switch to Broadcast Dark inside SettingsDrawer
    fireEvent.click(screen.getByLabelText(/open settings/i));
    fireEvent.click(screen.getByRole('button', { name: /broadcast dark/i }));

    expect(main.className).toContain('bg-[#020617]');
    expect(screen.getByTestId('court-surface')).toHaveAttribute(
      'fill',
      '#0A3D36'
    );
    expect(peekBar.className).toContain('bg-slate-900/95');
    expect(container.innerHTML).not.toContain('#FACC15');
  });

  it('shows incoming-shot-arrow and label during open rally and hides them on Serve Start', async () => {
    render(<App />);

    expect(
      await screen.findByTestId('incoming-shot-arrow')
    ).toBeInTheDocument();
    expect(screen.getByTestId('incoming-shot-label')).toHaveTextContent(
      /↓ Clear/
    );

    // One-tap Serve Start (code 10) directly in Row 4 inline strip
    fireEvent.click(screen.getByTestId('inline-shot-chip-10'));

    expect(screen.queryByTestId('incoming-shot-arrow')).toBeNull();
    expect(screen.queryByTestId('incoming-shot-label')).toBeNull();
  });

  it('tapping return-pill-2 selects rank 2 and updates CoachingPeekBar without expanding the drawer', async () => {
    render(<App />);

    const pill2 = await screen.findByTestId('return-pill-2');
    expect(pill2).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(pill2);

    expect(screen.getByTestId('return-pill-2')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // CoachingPeekBar header toggle stays collapsed (aria-expanded="false")
    const peekBar = screen.getByTestId('coaching-peek-bar');
    const toggleBtn = within(peekBar).getByRole('button', {
      name: /show all 3 shot options/i,
    });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
  });

  it('switches language to ID in SettingsDrawer and updates header, court zones, action strip, and coaching bar live with zero jargon', async () => {
    const { container } = render(<App />);

    await screen.findByTestId('incoming-shot-label');

    fireEvent.click(screen.getByLabelText(/open settings/i));
    fireEvent.click(screen.getByRole('button', { name: 'ID' }));
    fireEvent.click(screen.getByLabelText(/tutup pengaturan/i));

    // Header playstyle pill localized
    expect(screen.getByTestId('persona-pill-Neutral')).toHaveTextContent(
      'Semua'
    );
    // Court zones localized
    expect(screen.getByTestId('zone-label-1').textContent).toBe('DepanKiri');
    expect(screen.getByTestId('zone-label-9').textContent).toBe(
      'BelakangKanan'
    );
    // Row 4 Action Strip localized
    const strip = screen.getByTestId('court-action-strip');
    expect(within(strip).getByTestId('open-shot-sheet-btn')).toHaveTextContent(
      'Semua'
    );
    expect(within(strip).getByTestId('inline-shot-chip-2')).toHaveTextContent(
      'Lob'
    );
    // Incoming pill localized
    expect(screen.getByTestId('incoming-shot-label')).toHaveTextContent(
      /↓ Lob/
    );
    // Zero forbidden jargon in visible UI
    expect(container.textContent).not.toMatch(
      /Acting Score|Ball Round|DLT|homography|TTS|Tier-2|PII|\(v2/i
    );
  });

  it('mounts PersistentMediaDockHost in Row 2 from SettingsDrawer, steps offline sample rally, keeps Reset Rally interactive, and has zero #FACC15', async () => {
    const { container } = render(<App />);

    // Open Match Video Analysis from SettingsDrawer
    fireEvent.click(screen.getByLabelText(/open settings/i));
    fireEvent.click(
      screen.getByRole('button', { name: /analyze match video/i })
    );

    const mediaDockSlot = screen.getByTestId('media-dock-slot');
    expect(mediaDockSlot.className).toContain('z-20');

    const dockHost = await screen.findByTestId('media-dock-host');
    expect(mediaDockSlot).toContainElement(dockHost);
    expect(screen.getByTestId('video-analysis-dock')).toBeInTheDocument();

    // Row 3 court-stage and Row 4 court-action-strip remain visible & interactive
    expect(screen.getByTestId('court-stage')).toBeInTheDocument();
    const actionStrip = screen.getByTestId('court-action-strip');
    expect(actionStrip).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('#FACC15');

    // Load offline sample rally -> auto-collapses into video-rally-stepper
    fireEvent.click(
      screen.getByRole('button', { name: /try offline sample rally/i })
    );

    const stepper = screen.getByTestId('video-rally-stepper');
    expect(stepper).toBeInTheDocument();
    expect(screen.getByTestId('stepper-label')).toHaveTextContent(/Shot 1\//);
    expect(container.innerHTML).not.toContain('#FACC15');

    // Step forward to Shot 2 without closing the dock
    fireEvent.click(screen.getByTestId('stepper-next'));
    expect(screen.getByTestId('video-rally-stepper')).toBeInTheDocument();
    expect(screen.getByTestId('stepper-label')).toHaveTextContent(/Shot 2\//);

    // Click Reset Rally in Row 4 -> works freely without closing or pausing video-rally-stepper
    const resetBtn = within(actionStrip).getByRole('button', {
      name: 'Reset Rally',
    });
    fireEvent.click(resetBtn);
    expect(screen.getByTestId('video-rally-stepper')).toBeInTheDocument();
    expect(screen.getByTestId('stepper-label')).toHaveTextContent(/Shot 2\//);

    // SettingsDrawer shows active video badge while dock is running
    fireEvent.click(screen.getByLabelText(/open settings/i));
    expect(screen.getByTestId('video-dock-active-badge')).toHaveTextContent(
      'Running'
    );
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
