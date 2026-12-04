import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as tier2Client from '../api/tier2Client';
import { VideoAnalysisModal } from './VideoAnalysisModal';

describe('VideoAnalysisModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects files > 50 MB or non-MP4/MOV extensions with plain error copy and zero network requests', () => {
    const requestSpy = vi.spyOn(tier2Client, 'requestVideoUploadSession');
    render(
      <VideoAnalysisModal
        isOpen={true}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /match video analysis/i });
    expect(screen.getByText('Match Video Analysis')).toBeInTheDocument();
    expect(dialog.textContent).not.toMatch(/Tier-2|\(v2\)/i);

    const input = screen.getByLabelText(/choose video/i);

    // Non-MP4/MOV file
    const badExt = new File(['abc'], 'match.avi', { type: 'video/x-msvideo' });
    fireEvent.change(input, { target: { files: [badExt] } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not analyze video. Check your connection and use an MP4 or MOV clip under 50 MB.'
    );

    // > 50 MB MP4 file
    const bigFile = new File(['x'], 'huge.mp4', { type: 'video/mp4' });
    Object.defineProperty(bigFile, 'size', {
      value: tier2Client.MAX_VIDEO_SIZE_BYTES + 1,
    });
    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not analyze video. Check your connection and use an MP4 or MOV clip under 50 MB.'
    );

    expect(requestSpy).not.toHaveBeenCalled();
  });

  it('loads offline sample rally with localized stroke names and hydrates court on Show on Court', () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(false);
    const onClose = vi.fn();
    const onLoadTimelineEvent = vi.fn();

    render(
      <VideoAnalysisModal
        isOpen={true}
        onClose={onClose}
        onLoadTimelineEvent={onLoadTimelineEvent}
        language="id"
      />
    );

    const dialog = screen.getByRole('dialog', {
      name: /analisis video pertandingan/i,
    });
    expect(dialog.textContent).not.toMatch(/Tier-2|\(v2\)/i);
    expect(screen.getByTestId('video-offline-notice')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /coba contoh reli offline/i })
    );

    expect(
      screen.getByText(/pukulan reli terdeteksi \(4 pukulan\)/i)
    ).toBeInTheDocument();
    // Localized Indonesian stroke names rendered via getLocalizedStrokeName
    expect(dialog.textContent).toMatch(/Lob|Smes|Dropshot|Netting/);

    const loadButtons = screen.getAllByRole('button', {
      name: /tampilkan di lapangan/i,
    });
    expect(loadButtons).toHaveLength(tier2Client.SAMPLE_MATCH_TIMELINE.length);

    fireEvent.click(loadButtons[1]);
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[1]
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stages, uploads chunks sequentially, finalizes, and polls until completed when online', async () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(true);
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
      <VideoAnalysisModal
        isOpen={true}
        onClose={vi.fn()}
        onLoadTimelineEvent={vi.fn()}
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
  });
});
