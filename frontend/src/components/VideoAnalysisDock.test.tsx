import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as tier2Client from '../api/tier2Client';
import { t } from '../i18n/translations';
import { VideoAnalysisDock } from './VideoAnalysisDock';

describe('VideoAnalysisDock', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  it('rejects files > 50 MB or non-MP4/MOV extensions with plain error copy and zero network requests', () => {
    const requestSpy = vi.spyOn(tier2Client, 'requestVideoUploadSession');
    render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
      />
    );

    const region = screen.getByRole('region', {
      name: /match video analysis/i,
    });
    expect(screen.getByTestId('video-analysis-dock')).toBeInTheDocument();
    expect(screen.getByText('Match Video Analysis')).toBeInTheDocument();
    expect(region.textContent).not.toMatch(/Tier-2|\(v2\)/i);

    const input = screen.getByLabelText(/choose video/i);

    // Non-MP4/MOV file
    const badExt = new File(['abc'], 'match.avi', { type: 'video/x-msvideo' });
    fireEvent.change(input, { target: { files: [badExt] } });
    expect(screen.getByTestId('video-error-alert')).toHaveTextContent(
      t('video.errorInvalidFile', 'en')
    );

    // > 50 MB MP4 file
    const bigFile = new File(['x'], 'huge.mp4', { type: 'video/mp4' });
    Object.defineProperty(bigFile, 'size', {
      value: tier2Client.MAX_VIDEO_SIZE_BYTES + 1,
    });
    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(screen.getByTestId('video-error-alert')).toHaveTextContent(
      t('video.errorInvalidFile', 'en')
    );

    expect(requestSpy).not.toHaveBeenCalled();
  });

  it('loads offline sample rally in Indonesian, auto-loads Shot 1 & auto-collapses, and hydrates Shot 2 on Show on Court', () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(false);
    const onMinimize = vi.fn();
    const onClose = vi.fn();
    const onLoadTimelineEvent = vi.fn();

    render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={onMinimize}
        onExpand={vi.fn()}
        onClose={onClose}
        onLoadTimelineEvent={onLoadTimelineEvent}
        language="id"
      />
    );

    const region = screen.getByRole('region', {
      name: /analisis video pertandingan/i,
    });
    expect(region.textContent).not.toMatch(/Tier-2|\(v2\)/i);
    expect(screen.getByTestId('video-offline-notice')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /coba contoh reli offline/i })
    );

    // D-06: auto-loads Shot 1 and auto-collapses without closing
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[0]
    );
    expect(onMinimize).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    expect(
      screen.getByText(/pukulan reli terdeteksi \(4 pukulan\)/i)
    ).toBeInTheDocument();
    expect(region.textContent).toMatch(/Lob|Smes|Dropshot|Netting/);

    const loadButtons = screen.getAllByRole('button', {
      name: /tampilkan di lapangan/i,
    });
    expect(loadButtons).toHaveLength(tier2Client.SAMPLE_MATCH_TIMELINE.length);

    fireEvent.click(loadButtons[1]);
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[1]
    );
    expect(onMinimize).toHaveBeenCalledTimes(2);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('stages, uploads chunks sequentially, finalizes, polls until completed, auto-loads Shot 1 and auto-collapses', async () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(true);
    const onMinimize = vi.fn();
    const onLoadTimelineEvent = vi.fn();
    const sessionSpy = vi
      .spyOn(tier2Client, 'requestVideoUploadSession')
      .mockResolvedValue({
        session_id: 'sess-video-123',
        status: 'staged_v2_preview',
        max_size_bytes: tier2Client.MAX_VIDEO_SIZE_BYTES,
        chunk_count: 2,
        supported_codecs: ['H.264/MP4'],
        pipeline_roadmap: [],
      });
    const chunkSpy = vi
      .spyOn(tier2Client, 'uploadVideoChunk')
      .mockResolvedValue({
        session_id: 'sess-video-123',
        chunk_idx: 0,
        received_bytes: 1_048_576,
        total_received_bytes: 1_048_576,
        received_chunks: 1,
        total_chunks: 2,
      });
    const finalizeSpy = vi
      .spyOn(tier2Client, 'finalizeVideoUpload')
      .mockResolvedValue({
        session_id: 'sess-video-123',
        status: 'processing',
        total_bytes: 1_500_000,
        total_chunks: 2,
      });
    const pollSpy = vi
      .spyOn(tier2Client, 'pollVideoSession')
      .mockResolvedValueOnce({
        session_id: 'sess-video-123',
        status: 'processing',
        progress_pct: 50,
        received_chunks: 2,
        total_chunks: 2,
        events: [],
        error: null,
      })
      .mockResolvedValueOnce({
        session_id: 'sess-video-123',
        status: 'completed',
        progress_pct: 100,
        received_chunks: 2,
        total_chunks: 2,
        events: [tier2Client.SAMPLE_MATCH_TIMELINE[0]],
        error: null,
      });

    render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={onMinimize}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={onLoadTimelineEvent}
        pollIntervalMs={10}
      />
    );

    const validFile = new File([new Uint8Array(1_500_000)], 'match.mp4', {
      type: 'video/mp4',
    });
    const input = screen.getByLabelText(/choose video/i);
    fireEvent.change(input, { target: { files: [validFile] } });

    fireEvent.click(
      screen.getByRole('button', { name: /analyze match video/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/detected rally shots \(1 shots\)/i)
      ).toBeInTheDocument();
    });

    expect(sessionSpy).toHaveBeenCalledTimes(1);
    expect(chunkSpy).toHaveBeenCalledTimes(2);
    expect(chunkSpy).toHaveBeenNthCalledWith(
      1,
      'sess-video-123',
      0,
      expect.any(Blob)
    );
    expect(chunkSpy).toHaveBeenNthCalledWith(
      2,
      'sess-video-123',
      1,
      expect.any(Blob)
    );
    expect(finalizeSpy).toHaveBeenCalledWith('sess-video-123');
    expect(pollSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100'
    );
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[0]
    );
    expect(onMinimize).toHaveBeenCalledTimes(1);
  });

  it('renders minimized 56px rally stepper with boundary clamping, Expand, and Close controls', () => {
    const onExpand = vi.fn();
    const onClose = vi.fn();
    const onLoadTimelineEvent = vi.fn();

    const { rerender } = render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={onExpand}
        onClose={onClose}
        onLoadTimelineEvent={onLoadTimelineEvent}
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: /try offline sample rally/i })
    );

    rerender(
      <VideoAnalysisDock
        dockState="minimized"
        onMinimize={vi.fn()}
        onExpand={onExpand}
        onClose={onClose}
        onLoadTimelineEvent={onLoadTimelineEvent}
      />
    );

    expect(screen.getByTestId('video-rally-stepper')).toBeInTheDocument();
    expect(screen.getByTestId('stepper-prev')).toBeDisabled();
    expect(screen.getByTestId('stepper-next')).not.toBeDisabled();
    expect(screen.getByTestId('stepper-label')).toHaveTextContent(
      /^Shot 1\/4 · /
    );

    // Step forward to Shot 2
    fireEvent.click(screen.getByTestId('stepper-next'));
    expect(onLoadTimelineEvent).toHaveBeenLastCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[1]
    );
    expect(screen.getByTestId('stepper-label')).toHaveTextContent(
      /^Shot 2\/4 · /
    );
    expect(screen.getByTestId('stepper-prev')).not.toBeDisabled();

    // Step forward to Shot 3 and Shot 4 -> stepper-next becomes disabled
    fireEvent.click(screen.getByTestId('stepper-next'));
    fireEvent.click(screen.getByTestId('stepper-next'));
    expect(screen.getByTestId('stepper-label')).toHaveTextContent(
      /^Shot 4\/4 · /
    );
    expect(screen.getByTestId('stepper-next')).toBeDisabled();

    // Expand and Close
    fireEvent.click(screen.getByTestId('dock-expand'));
    expect(onExpand).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('dock-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps active upload/polling alive as compact progress strip when minimized and transitions to Shot 1 on completion', async () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(true);
    const onLoadTimelineEvent = vi.fn();

    let resolveSecondPoll!: (
      value: Awaited<ReturnType<typeof tier2Client.pollVideoSession>>
    ) => void;
    const secondPollPromise = new Promise<
      Awaited<ReturnType<typeof tier2Client.pollVideoSession>>
    >((resolve) => {
      resolveSecondPoll = resolve;
    });

    vi.spyOn(tier2Client, 'requestVideoUploadSession').mockResolvedValue({
      session_id: 'sess-min-poll',
      status: 'staged_v2_preview',
      max_size_bytes: tier2Client.MAX_VIDEO_SIZE_BYTES,
      chunk_count: 1,
      supported_codecs: ['H.264/MP4'],
      pipeline_roadmap: [],
    });
    vi.spyOn(tier2Client, 'uploadVideoChunk').mockResolvedValue({
      session_id: 'sess-min-poll',
      chunk_idx: 0,
      received_bytes: 512,
      total_received_bytes: 512,
      received_chunks: 1,
      total_chunks: 1,
    });
    vi.spyOn(tier2Client, 'finalizeVideoUpload').mockResolvedValue({
      session_id: 'sess-min-poll',
      status: 'processing',
      total_bytes: 512,
      total_chunks: 1,
    });
    vi.spyOn(tier2Client, 'pollVideoSession')
      .mockResolvedValueOnce({
        session_id: 'sess-min-poll',
        status: 'processing',
        progress_pct: 40,
        received_chunks: 1,
        total_chunks: 1,
        events: [],
        error: null,
      })
      .mockImplementationOnce(() => secondPollPromise);

    const { rerender } = render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={onLoadTimelineEvent}
        pollIntervalMs={10}
      />
    );

    const validFile = new File([new Uint8Array(512)], 'rally.mp4', {
      type: 'video/mp4',
    });
    fireEvent.change(screen.getByLabelText(/choose video/i), {
      target: { files: [validFile] },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /analyze match video/i })
    );

    // Wait until polling starts
    await waitFor(() => {
      expect(screen.getByTestId('dock-minimize')).toBeInTheDocument();
    });

    // Minimize while polling is active (D-08)
    rerender(
      <VideoAnalysisDock
        dockState="minimized"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={onLoadTimelineEvent}
        pollIntervalMs={10}
      />
    );

    const strip = screen.getByTestId('video-rally-stepper');
    expect(strip).toHaveTextContent(/%/);
    expect(screen.queryByTestId('stepper-next')).not.toBeInTheDocument();

    // Complete second poll -> transitions automatically to Shot 1 stepper
    resolveSecondPoll({
      session_id: 'sess-min-poll',
      status: 'completed',
      progress_pct: 100,
      received_chunks: 1,
      total_chunks: 1,
      events: tier2Client.SAMPLE_MATCH_TIMELINE,
      error: null,
    });

    await waitFor(() => {
      expect(screen.getByTestId('stepper-label')).toHaveTextContent(
        /^Shot 1\/4 · /
      );
    });
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[0]
    );
  });

  it('renders XSS payload filename strictly as a plain text node without injecting HTML', () => {
    const { container } = render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
      />
    );

    const maliciousName = '<img src=x onerror=alert(1)>.mp4';
    const file = new File(['abc'], maliciousName, { type: 'video/mp4' });
    fireEvent.change(screen.getByLabelText(/choose video/i), {
      target: { files: [file] },
    });

    expect(screen.getByText(maliciousName)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('uses zero legacy #FACC15 classes across Green and Dark themes', () => {
    const { container, rerender } = render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
        theme="green"
      />
    );
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <VideoAnalysisDock
        dockState="minimized"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
        theme="dark"
      />
    );
    expect(container.innerHTML).not.toContain('#FACC15');
  });

  it('renders Camera Angle toggle (Court Level default), omits offline notice online, and shows structured server_unreachable error', async () => {
    const sessionSpy = vi
      .spyOn(tier2Client, 'requestVideoUploadSession')
      .mockResolvedValueOnce(null);
    vi.spyOn(tier2Client, 'getLastVideoFailureReason').mockReturnValueOnce(
      'server_unreachable'
    );

    render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
      />
    );

    // Online: no false Wi-Fi / offline notice
    expect(screen.queryByTestId('video-offline-notice')).not.toBeInTheDocument();

    // Camera Angle toggle defaults to Court Level
    expect(screen.getByTestId('video-camera-angle-toggle')).toBeInTheDocument();
    const courtLevelBtn = screen.getByTestId('camera-angle-court-level');
    const highAngleBtn = screen.getByTestId('camera-angle-high-angle');
    expect(courtLevelBtn).toHaveAttribute('aria-pressed', 'true');
    expect(highAngleBtn).toHaveAttribute('aria-pressed', 'false');

    // Switch to High Angle
    fireEvent.click(highAngleBtn);
    expect(courtLevelBtn).toHaveAttribute('aria-pressed', 'false');
    expect(highAngleBtn).toHaveAttribute('aria-pressed', 'true');

    // Select file -> Analyze button is enabled online
    const validFile = new File([new Uint8Array(1024)], 'match.mp4', {
      type: 'video/mp4',
    });
    fireEvent.change(screen.getByLabelText(/choose video/i), {
      target: { files: [validFile] },
    });
    const analyzeBtn = screen.getByRole('button', {
      name: /analyze match video/i,
    });
    expect(analyzeBtn).not.toBeDisabled();

    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      expect(screen.getByTestId('video-error-alert')).toHaveTextContent(
        t('video.errorServerUnreachable', 'en')
      );
    });
    expect(sessionSpy).toHaveBeenCalledWith(
      expect.objectContaining({ camera_angle: 'high_angle' }),
      undefined,
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        onWakingUp: expect.any(Function),
      })
    );
  });

  it('shows video-offline-notice and disables Analyze Match Video when navigator.onLine is false', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });

    render(
      <VideoAnalysisDock
        dockState="expanded"
        onMinimize={vi.fn()}
        onExpand={vi.fn()}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
      />
    );

    expect(screen.getByTestId('video-offline-notice')).toBeInTheDocument();
    const validFile = new File([new Uint8Array(1024)], 'offline.mp4', {
      type: 'video/mp4',
    });
    fireEvent.change(screen.getByLabelText(/choose video/i), {
      target: { files: [validFile] },
    });
    expect(
      screen.getByRole('button', { name: /analyze match video/i })
    ).toBeDisabled();
  });
});
