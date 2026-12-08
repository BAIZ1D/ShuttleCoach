import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveCameraDock } from './LiveCameraDock';

function createMockStream() {
  const stopTrack = vi.fn();
  const stream = {
    getTracks: () => [{ stop: stopTrack }],
  } as unknown as MediaStream;
  return { stream, stopTrack };
}

describe('LiveCameraDock', () => {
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
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={onClose}
        onRadarUpdate={onRadarUpdate}
        onOpenCalibration={vi.fn()}
      />
    );

    const region = screen.getByRole('region', { name: /live camera coach/i });
    expect(region).toBeInTheDocument();
    expect(screen.getByTestId('live-camera-dock')).toBeInTheDocument();
    expect(screen.getByText('Live Camera Coach')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Court Line Setup/i })
    ).toBeInTheDocument();
    expect(region.textContent).not.toMatch(/DLT|homography|TTS|\(v2\)/i);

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

    // Idle dock shows dock-close and dismisses on click
    fireEvent.click(screen.getByTestId('dock-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('handles missing getUserMedia gracefully with plain localized fallback guidance', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });

    render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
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
    expect(banner).toHaveAttribute('role', 'alert');
    expect(banner).toHaveTextContent(
      'Camera access is off. Allow camera permission in your browser settings, then tap Try Again.'
    );
    expect(
      screen.getByRole('button', { name: /Try Again/i })
    ).toBeInTheDocument();
  });

  it('runs Practice Demo, auto-minimizes once, updates live-radar-status-pill, and keeps emitting onRadarUpdate while minimized', async () => {
    const onMinimize = vi.fn();
    const onRadarUpdate = vi.fn();

    const { rerender } = render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={onMinimize}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={onRadarUpdate}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /run practice demo/i }));

    expect(onMinimize).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /demo/i
    );

    // Transition to minimized and confirm live radar updates continue
    rerender(
      <LiveCameraDock
        dockState="minimized"
        homography={null}
        onMinimize={onMinimize}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={onRadarUpdate}
      />
    );

    expect(screen.getByTestId('media-dock-mini-player')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });

    expect(onRadarUpdate).toHaveBeenCalled();
    expect(onMinimize).toHaveBeenCalledTimes(1);

    // Re-expand stays expanded without re-triggering auto-minimize
    rerender(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={onMinimize}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={onRadarUpdate}
      />
    );

    expect(screen.getByTestId('live-radar-status-pill')).toHaveTextContent(
      /hits:\s*[1-9]/i
    );
    expect(onMinimize).toHaveBeenCalledTimes(1);
  });

  it('omits Voice Ready clutter when voice is ready and localizes Drill Feed options in Indonesian', () => {
    const onToggleVoice = vi.fn();
    const onTestVoice = vi.fn();

    render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        launchRequest={{ id: 1, mode: 'drill' }}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
        voiceEnabled={false}
        voiceStatus="ready"
        onToggleVoice={onToggleVoice}
        onTestVoice={onTestVoice}
        language="id"
      />
    );

    const region = screen.getByRole('region', {
      name: /kamera pelatih langsung/i,
    });
    expect(screen.getByText('Kamera Pelatih Langsung')).toBeInTheDocument();
    expect(screen.queryByText('Suara Siap')).not.toBeInTheDocument();
    expect(region.textContent).not.toMatch(
      /Voice Ready|Suara Siap|DLT|homography|TTS|\(v2\)/i
    );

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

  it('preserves exact <video> DOM node identity (Object.is) across expanded -> minimized -> expanded transitions', () => {
    const { rerender } = render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
      />
    );

    const videoExpanded1 = screen.getByTestId('live-camera-video');
    expect(videoExpanded1.tagName).toBe('VIDEO');
    expect(videoExpanded1).toHaveAttribute('playsinline');

    rerender(
      <LiveCameraDock
        dockState="minimized"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
      />
    );

    const videoMinimized = screen.getByTestId('live-camera-video');
    expect(Object.is(videoExpanded1, videoMinimized)).toBe(true);

    rerender(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
      />
    );

    const videoExpanded2 = screen.getByTestId('live-camera-video');
    expect(Object.is(videoExpanded1, videoExpanded2)).toBe(true);
  });

  it('shows Drill Mode feed stroke summary in minimized mini-player and supports Expand and Stop controls', () => {
    const onExpand = vi.fn();
    const onClose = vi.fn();
    const getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const { rerender } = render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        launchRequest={{ id: 1, mode: 'drill', drillStroke: 4 }}
        onMinimize={vi.fn()}
        onExpand={onExpand}
        onClose={onClose}
        onRadarUpdate={vi.fn()}
      />
    );

    // launchRequest preselects Drill Mode + Smash without auto-starting camera (D-11)
    expect(getUserMedia).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /run practice demo/i }));

    rerender(
      <LiveCameraDock
        dockState="minimized"
        homography={null}
        launchRequest={{ id: 1, mode: 'drill', drillStroke: 4 }}
        onMinimize={vi.fn()}
        onExpand={onExpand}
        onClose={onClose}
        onRadarUpdate={vi.fn()}
      />
    );

    const miniPlayer = screen.getByTestId('media-dock-mini-player');
    expect(miniPlayer).toHaveTextContent('Practice Demo · 0 hits');
    expect(miniPlayer).toHaveTextContent('Drill: Net Shot');

    fireEvent.click(screen.getByTestId('dock-expand'));
    expect(onExpand).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('dock-stop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onOpenCalibration without stopping active MediaStreamTracks', async () => {
    const { stream, stopTrack } = createMockStream();
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    const onOpenCalibration = vi.fn();

    render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
        onOpenCalibration={onOpenCalibration}
      />
    );

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /start live camera/i })
      );
    });

    expect(getUserMedia).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Court Line Setup/i }));
    expect(onOpenCalibration).toHaveBeenCalledTimes(1);
    expect(stopTrack).not.toHaveBeenCalled();

    // Tapping dock-stop stops the active MediaStreamTrack and dismisses dock
    fireEvent.click(screen.getByTestId('dock-stop'));
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });

  it('uses zero legacy #FACC15 classes across Green and Dark themes', () => {
    const { container, rerender } = render(
      <LiveCameraDock
        dockState="expanded"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
        theme="green"
      />
    );
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <LiveCameraDock
        dockState="minimized"
        homography={null}
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onRadarUpdate={vi.fn()}
        theme="dark"
      />
    );
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
