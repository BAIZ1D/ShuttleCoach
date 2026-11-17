import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as tier2Client from '../api/tier2Client';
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

  it('defaults telemetry opt-in to OFF, toggles it, and handles v2 video staging handshake', async () => {
    const onSetTelemetryOptIn = vi.fn();
    const onOpenVideoAnalysis = vi.fn();
    const stagingSpy = vi
      .spyOn(tier2Client, 'requestVideoUploadSession')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        session_id: '11111111-1111-4111-8111-111111111111',
        status: 'staged_v2_preview',
        max_size_bytes: 52_428_800,
        chunk_count: 12,
        supported_codecs: ['H.264/MP4'],
        pipeline_roadmap: [
          {
            stage: '1_shuttle_tracking',
            component: 'TrackNet',
            description: 'Shuttle tracking',
          },
        ],
      });

    render(
      <SettingsDrawer
        {...makeProps({
          onSetTelemetryOptIn,
          onOpenVideoAnalysis,
        })}
      />
    );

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

    const handshakeBtn = screen.getByRole('button', {
      name: /test v2 staging handshake/i,
    });
    fireEvent.click(handshakeBtn);

    await waitFor(() => {
      expect(screen.getByTestId('video-staging-notice')).toHaveTextContent(
        /offline or tier-2 api unconfigured/i
      );
    });

    fireEvent.click(handshakeBtn);
    await waitFor(() => {
      expect(screen.getByTestId('video-staging-result')).toHaveTextContent(
        '11111111-1111-4111-8111-111111111111'
      );
    });
    expect(stagingSpy).toHaveBeenCalledTimes(2);
    stagingSpy.mockRestore();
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
});
