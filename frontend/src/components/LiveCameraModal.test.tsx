import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveCameraModal } from './LiveCameraModal';

describe('LiveCameraModal', () => {
  const originalMediaDevices = navigator.mediaDevices;

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    vi.restoreAllMocks();
  });

  it('renders Live Match and Drill Mode toggle and reveals manual feed stroke selector in Drill Mode', () => {
    const onClose = vi.fn();
    const onRadarUpdate = vi.fn();

    render(
      <LiveCameraModal
        isOpen={true}
        onClose={onClose}
        onRadarUpdate={onRadarUpdate}
      />
    );

    expect(
      screen.getByRole('dialog', { name: /live camera perception/i })
    ).toBeInTheDocument();

    const liveBtn = screen.getByRole('button', { name: /live match/i });
    const drillBtn = screen.getByRole('button', { name: /drill mode/i });
    expect(liveBtn).toHaveAttribute('aria-pressed', 'true');
    expect(drillBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByLabelText(/drill feed stroke/i)).not.toBeInTheDocument();

    fireEvent.click(drillBtn);
    expect(drillBtn).toHaveAttribute('aria-pressed', 'true');

    const selector = screen.getByLabelText(/drill feed stroke/i);
    expect(selector).toBeInTheDocument();
    expect(selector.className).toContain('text-base');
    expect(selector.className).not.toContain('text-sm');

    fireEvent.change(selector, { target: { value: '4' } });
    expect(onRadarUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        incomingStrokeCode: 4,
      })
    );
  });

  it('handles missing getUserMedia gracefully with fallback notice', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });

    render(
      <LiveCameraModal
        isOpen={true}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start camera/i }));
    });

    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /unavailable/i
    );
    expect(screen.getByTestId('camera-fallback-banner')).toBeInTheDocument();
  });

  it('runs Synthetic Rally Demo, updates live-radar-status-pill, and invokes onRadarUpdate', async () => {
    const onRadarUpdate = vi.fn();

    render(
      <LiveCameraModal
        isOpen={true}
        onClose={vi.fn()}
        onRadarUpdate={onRadarUpdate}
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: /run synthetic rally demo/i })
    );

    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /demo/i
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });

    expect(onRadarUpdate).toHaveBeenCalled();
    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /hits:\s*[1-9]/i
    );
  });

  it('renders compact Voice Cues toggle and Test Voice button inside the modal', () => {
    const onToggleVoice = vi.fn();
    const onTestVoice = vi.fn();

    render(
      <LiveCameraModal
        isOpen={true}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
        voiceEnabled={false}
        voiceStatus="ready"
        onToggleVoice={onToggleVoice}
        onTestVoice={onTestVoice}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: /voice cues: off/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(onToggleVoice).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /test voice/i }));
    expect(onTestVoice).toHaveBeenCalledTimes(1);
    expect(screen.getByText('TTS Ready')).toBeInTheDocument();
  });
});
