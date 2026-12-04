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

  it('renders Live Match and Drill Mode toggle and reveals localized feed stroke selector in Drill Mode', () => {
    const onClose = vi.fn();
    const onRadarUpdate = vi.fn();

    render(
      <LiveCameraModal
        isOpen={true}
        onClose={onClose}
        onRadarUpdate={onRadarUpdate}
        onOpenCalibration={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /live camera coach/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Live Camera Coach')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Court Line Setup/i })
    ).toBeInTheDocument();
    expect(dialog.textContent).not.toMatch(/DLT|homography|TTS|\(v2\)/i);

    const liveBtn = screen.getByRole('button', { name: /live match/i });
    const drillBtn = screen.getByRole('button', { name: /drill mode/i });
    expect(liveBtn).toHaveAttribute('aria-pressed', 'true');
    expect(drillBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByLabelText(/drill feed shot/i)).not.toBeInTheDocument();

    fireEvent.click(drillBtn);
    expect(drillBtn).toHaveAttribute('aria-pressed', 'true');

    const selector = screen.getByLabelText(/drill feed shot/i);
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

  it('handles missing getUserMedia gracefully with plain localized fallback guidance', async () => {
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
      fireEvent.click(
        screen.getByRole('button', { name: /start live camera/i })
      );
    });

    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /unavailable/i
    );
    const banner = screen.getByTestId('camera-fallback-banner');
    expect(banner).toHaveTextContent(
      'Camera access is off. Allow camera permission in your browser settings, then tap Try Again.'
    );
    expect(screen.getByRole('button', { name: /Try Again/i })).toBeInTheDocument();
  });

  it('runs Practice Demo, updates live-radar-status-pill, and invokes onRadarUpdate', async () => {
    const onRadarUpdate = vi.fn();

    render(
      <LiveCameraModal
        isOpen={true}
        onClose={vi.fn()}
        onRadarUpdate={onRadarUpdate}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /run practice demo/i }));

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

  it('renders Voice Ready (no TTS jargon) and localizes Drill Feed options in Indonesian', () => {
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
        initialMode="drill"
        language="id"
      />
    );

    const dialog = screen.getByRole('dialog', {
      name: /kamera pelatih langsung/i,
    });
    expect(screen.getByText('Kamera Pelatih Langsung')).toBeInTheDocument();
    expect(screen.getByText('Suara Siap')).toBeInTheDocument();
    expect(dialog.textContent).not.toMatch(/DLT|homography|TTS|\(v2\)/i);

    const toggleBtn = screen.getByRole('button', {
      name: /arahan suara: mati/i,
    });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(onToggleVoice).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /tes suara/i }));
    expect(onTestVoice).toHaveBeenCalledTimes(1);

    const selector = screen.getByLabelText(/pukulan umpan latihan/i);
    expect(selector.textContent).toContain('Smes');
    expect(selector.textContent).toContain('Netting');
  });
});
