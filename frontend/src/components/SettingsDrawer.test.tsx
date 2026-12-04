import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SettingsDrawer } from './SettingsDrawer';

function makeProps(overrides = {}) {
  return {
    isOpen: true,
    actingScore: 10,
    opponentScore: 8,
    ballRound: 3,
    incomingCode: 2,
    language: 'en' as const,
    theme: 'green' as const,
    independentShuttle: false,
    onClose: vi.fn(),
    onSetActingScore: vi.fn(),
    onSetOpponentScore: vi.fn(),
    onSetBallRound: vi.fn(),
    onSelectStroke: vi.fn(),
    onSetLanguage: vi.fn(),
    onSetTheme: vi.fn(),
    onSetIndependentShuttle: vi.fn(),
    onResetRally: vi.fn(),
    onResetSettings: vi.fn(),
    ...overrides,
  };
}

describe('SettingsDrawer', () => {
  it('renders 4-state engine-status-pill, latency pill, update notice, and clamps score steppers to 0..30', () => {
    const onSetActingScore = vi.fn();
    const onSetOpponentScore = vi.fn();
    const onApplyUpdate = vi.fn();

    const { rerender } = render(
      <SettingsDrawer
        {...makeProps({
          actingScore: 30,
          opponentScore: 0,
          offlineState: 'preview',
          latencyMs: 24.6,
          updateAvailable: true,
          onApplyUpdate,
          onSetActingScore,
          onSetOpponentScore,
        })}
      />
    );

    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Preview Engine'
    );
    expect(screen.getByTestId('settings-latency-pill')).toHaveTextContent(
      '25 ms'
    );

    const updateBanner = screen.getByTestId('sw-update-banner');
    expect(updateBanner).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(onApplyUpdate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('Increase Acting Score'));
    expect(onSetActingScore).toHaveBeenCalledWith(30);

    fireEvent.click(screen.getByLabelText('Decrease Opponent Score'));
    expect(onSetOpponentScore).toHaveBeenCalledWith(0);

    rerender(
      <SettingsDrawer
        {...makeProps({
          offlineState: 'warming',
          latencyMs: null,
        })}
      />
    );
    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Warming AI…'
    );
    expect(
      screen.queryByTestId('settings-latency-pill')
    ).not.toBeInTheDocument();

    rerender(
      <SettingsDrawer
        {...makeProps({
          offlineState: 'ready',
          latencyMs: 12.1,
        })}
      />
    );
    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Offline Ready'
    );

    rerender(
      <SettingsDrawer
        {...makeProps({
          offlineState: 'offline',
          latencyMs: 14.4,
        })}
      />
    );
    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Offline Mode'
    );
  });

  it('toggles Serve Start (Round 1), language, theme, and independent shuttle', () => {
    const onSetBallRound = vi.fn();
    const onSetLanguage = vi.fn();
    const onSetTheme = vi.fn();
    const onSetIndependentShuttle = vi.fn();

    render(
      <SettingsDrawer
        {...makeProps({
          onSetBallRound,
          onSetLanguage,
          onSetTheme,
          onSetIndependentShuttle,
        })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /serve start/i }));
    expect(onSetBallRound).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole('button', { name: 'ID' }));
    expect(onSetLanguage).toHaveBeenCalledWith('id');

    fireEvent.click(
      screen.getByRole('button', { name: /high-contrast dark/i })
    );
    expect(onSetTheme).toHaveBeenCalledWith('dark');

    fireEvent.click(
      screen.getByRole('button', { name: /incoming shuttle drag/i })
    );
    expect(onSetIndependentShuttle).toHaveBeenCalledWith(true);
  });

  it('requires inline two-tap confirmation for Reset Settings', () => {
    const onResetSettings = vi.fn();
    render(<SettingsDrawer {...makeProps({ onResetSettings })} />);

    fireEvent.click(screen.getByRole('button', { name: /reset settings/i }));
    expect(onResetSettings).not.toHaveBeenCalled();
    expect(
      screen.getByText(/restore default english language/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm reset/i }));
    expect(onResetSettings).toHaveBeenCalledTimes(1);
  });

  it('defaults telemetry opt-in to OFF, toggles it, stacks score steppers on narrow screens, uses 16px select, and omits Test v2 Staging Handshake', () => {
    const onSetTelemetryOptIn = vi.fn();
    const onOpenVideoAnalysis = vi.fn();

    render(
      <SettingsDrawer
        {...makeProps({
          onSetTelemetryOptIn,
          onOpenVideoAnalysis,
        })}
      />
    );

    const scoreGrid = screen.getByTestId('score-steppers-grid');
    expect(scoreGrid.className).toContain('grid-cols-1');
    expect(scoreGrid.className).toContain('sm:grid-cols-2');

    const incomingSelect = screen.getByLabelText('Incoming Stroke');
    expect(incomingSelect.className).toContain('text-base');
    expect(incomingSelect.className).not.toContain('text-sm');

    const telemetryBtn = screen.getByRole('button', {
      name: /telemetry sharing: off/i,
    });
    expect(telemetryBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(telemetryBtn);
    expect(onSetTelemetryOptIn).toHaveBeenCalledWith(true);

    expect(screen.getByText('Video Analysis (v2 Preview)')).toBeInTheDocument();
    expect(
      screen.getByText(/MP4 \/ MOV \(H\.264\), <= 50 MB/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /upload & analyze clip \(v2\)/i })
    );
    expect(onOpenVideoAnalysis).toHaveBeenCalledTimes(1);

    expect(screen.queryByText(/Test v2 Staging Handshake/i)).toBeNull();
  });

  it('displays voice coaching toggle (default OFF), Test Voice button, and Voice Unavailable status pill', () => {
    const onToggleVoice = vi.fn();
    const onTestVoice = vi.fn();

    const { rerender } = render(
      <SettingsDrawer
        {...makeProps({
          voiceEnabled: false,
          voiceStatus: 'fallback-visual',
          onToggleVoice,
          onTestVoice,
        })}
      />
    );

    expect(screen.getByTestId('voice-status-pill')).toHaveTextContent(
      'Voice Unavailable — Visual Cues Active'
    );

    const toggleBtn = screen.getByRole('button', { name: /voice cues: off/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(onToggleVoice).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /test voice/i }));
    expect(onTestVoice).toHaveBeenCalledTimes(1);

    rerender(
      <SettingsDrawer
        {...makeProps({
          voiceEnabled: true,
          voiceStatus: 'ready',
          onToggleVoice,
          onTestVoice,
        })}
      />
    );

    expect(screen.getByTestId('voice-status-pill')).toHaveTextContent(
      'Voice Ready'
    );
    expect(
      screen.getByRole('button', { name: /voice cues: on/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders Warm-Neutral Light chrome in Green theme, Matte Broadcast Slate in Dark theme, and zero #FACC15', () => {
    const { container, rerender } = render(
      <SettingsDrawer
        {...makeProps({
          theme: 'green',
          offlineState: 'ready',
          ballRound: 1,
          independentShuttle: true,
          voiceEnabled: true,
        })}
      />
    );

    const greenPanel = screen.getByTestId('settings-drawer-panel');
    expect(greenPanel.className).toContain('bg-stone-50/95');
    expect(greenPanel.className).toContain('text-slate-900');

    const greenStatusPill = screen.getByTestId('engine-status-pill');
    expect(greenStatusPill.className).toContain('bg-emerald-50');
    expect(greenStatusPill.className).toContain('text-emerald-800');
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <SettingsDrawer
        {...makeProps({
          theme: 'dark',
          offlineState: 'ready',
          ballRound: 1,
          independentShuttle: true,
          voiceEnabled: true,
        })}
      />
    );

    const darkPanel = screen.getByTestId('settings-drawer-panel');
    expect(darkPanel.className).toContain('bg-slate-900');
    expect(darkPanel.className).toContain('text-slate-100');

    const darkStatusPill = screen.getByTestId('engine-status-pill');
    expect(darkStatusPill.className).toContain('text-emerald-300');
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
