import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as tier2Client from '../api/tier2Client';
import { t } from '../i18n/translations';
import {
  resetHomography,
  saveHomography,
  type HomographyMatrix,
} from '../perception/homography';
import { useVideoAnalysis } from './useVideoAnalysis';

describe('useVideoAnalysis', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetHomography();
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  it('rejects non-MP4/MOV files and files > 50 MB with zero network requests', () => {
    const sessionSpy = vi.spyOn(tier2Client, 'requestVideoUploadSession');
    const onLoadTimelineEvent = vi.fn();

    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent,
      })
    );

    const badExt = new File(['abc'], 'match.avi', { type: 'video/x-msvideo' });
    act(() => {
      result.current.selectFile(badExt);
    });
    expect(result.current.selectedFile).toBeNull();
    expect(result.current.errorMessage).toMatch(/MP4 or MOV/i);

    const bigFile = new File(['x'], 'huge.mp4', { type: 'video/mp4' });
    Object.defineProperty(bigFile, 'size', {
      value: tier2Client.MAX_VIDEO_SIZE_BYTES + 1,
    });
    act(() => {
      result.current.selectFile(bigFile);
    });
    expect(result.current.selectedFile).toBeNull();
    expect(result.current.errorMessage).toMatch(/50 MB/i);

    const emptyFile = new File([], 'empty.mov', { type: 'video/quicktime' });
    act(() => {
      result.current.selectFile(emptyFile);
    });
    expect(result.current.selectedFile).toBeNull();
    expect(result.current.errorMessage).toBeTruthy();

    expect(sessionSpy).not.toHaveBeenCalled();
  });

  it('loadSampleTimeline() auto-loads Shot 1 and invokes onAutoCollapse once', () => {
    const onLoadTimelineEvent = vi.fn();
    const onAutoCollapse = vi.fn();

    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent,
        onAutoCollapse,
      })
    );

    act(() => {
      result.current.loadSampleTimeline();
    });

    expect(result.current.timeline).toEqual(tier2Client.SAMPLE_MATCH_TIMELINE);
    expect(result.current.activeIndex).toBe(0);
    expect(result.current.activeEvent).toEqual(
      tier2Client.SAMPLE_MATCH_TIMELINE[0]
    );
    expect(result.current.phase).toBe('completed');
    expect(result.current.progressPct).toBe(100);
    expect(result.current.canStepPrev).toBe(false);
    expect(result.current.canStepNext).toBe(true);
    expect(onLoadTimelineEvent).toHaveBeenCalledTimes(1);
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[0]
    );
    expect(onAutoCollapse).toHaveBeenCalledTimes(1);
  });

  it('clamps stepPrev() and stepNext() across [0, timeline.length - 1] without calling onAutoCollapse', () => {
    const onLoadTimelineEvent = vi.fn();
    const onAutoCollapse = vi.fn();

    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent,
        onAutoCollapse,
      })
    );

    act(() => {
      result.current.loadSampleTimeline();
    });
    onLoadTimelineEvent.mockClear();
    onAutoCollapse.mockClear();

    // At Shot 1 (index 0): stepPrev is a no-op
    act(() => {
      result.current.stepPrev();
    });
    expect(result.current.activeIndex).toBe(0);
    expect(onLoadTimelineEvent).not.toHaveBeenCalled();

    // Step forward through all remaining shots
    const lastIdx = tier2Client.SAMPLE_MATCH_TIMELINE.length - 1;
    for (let idx = 1; idx <= lastIdx; idx += 1) {
      act(() => {
        result.current.stepNext();
      });
      expect(result.current.activeIndex).toBe(idx);
      expect(onLoadTimelineEvent).toHaveBeenLastCalledWith(
        tier2Client.SAMPLE_MATCH_TIMELINE[idx]
      );
    }

    // At final shot: stepNext clamps and does not fire again
    expect(result.current.canStepNext).toBe(false);
    expect(result.current.canStepPrev).toBe(true);
    const callCountAtEnd = onLoadTimelineEvent.mock.calls.length;
    act(() => {
      result.current.stepNext();
    });
    expect(result.current.activeIndex).toBe(lastIdx);
    expect(onLoadTimelineEvent).toHaveBeenCalledTimes(callCountAtEnd);

    // Step back once
    act(() => {
      result.current.stepPrev();
    });
    expect(result.current.activeIndex).toBe(lastIdx - 1);
    expect(onLoadTimelineEvent).toHaveBeenLastCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[lastIdx - 1]
    );
    expect(onAutoCollapse).not.toHaveBeenCalled();
  });

  it('uploads 2 chunks, finalizes, polls to completion, auto-loads Shot 1, and triggers onAutoCollapse', async () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(true);
    const sessionSpy = vi
      .spyOn(tier2Client, 'requestVideoUploadSession')
      .mockResolvedValue({
        session_id: 'sess-video-456',
        status: 'staged_v2_preview',
        max_size_bytes: tier2Client.MAX_VIDEO_SIZE_BYTES,
        chunk_count: 2,
        supported_codecs: ['H.264/MP4'],
        pipeline_roadmap: [],
      });
    const chunkSpy = vi
      .spyOn(tier2Client, 'uploadVideoChunk')
      .mockResolvedValue({
        session_id: 'sess-video-456',
        chunk_idx: 0,
        received_bytes: 1_048_576,
        total_received_bytes: 1_048_576,
        received_chunks: 1,
        total_chunks: 2,
      });
    const finalizeSpy = vi
      .spyOn(tier2Client, 'finalizeVideoUpload')
      .mockResolvedValue({
        session_id: 'sess-video-456',
        status: 'processing',
        total_bytes: 1_500_000,
        total_chunks: 2,
      });
    const pollSpy = vi
      .spyOn(tier2Client, 'pollVideoSession')
      .mockResolvedValueOnce({
        session_id: 'sess-video-456',
        status: 'processing',
        progress_pct: 50,
        received_chunks: 2,
        total_chunks: 2,
        events: [],
        error: null,
      })
      .mockResolvedValueOnce({
        session_id: 'sess-video-456',
        status: 'completed',
        progress_pct: 100,
        received_chunks: 2,
        total_chunks: 2,
        events: tier2Client.SAMPLE_MATCH_TIMELINE.slice(0, 2),
        error: null,
      });

    const onLoadTimelineEvent = vi.fn();
    const onAutoCollapse = vi.fn();

    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent,
        onAutoCollapse,
        pollIntervalMs: 5,
      })
    );

    const validFile = new File([new Uint8Array(1_500_000)], 'match.mp4', {
      type: 'video/mp4',
    });
    act(() => {
      result.current.selectFile(validFile);
    });

    await act(async () => {
      await result.current.uploadAndAnalyze();
    });

    await waitFor(() => {
      expect(result.current.phase).toBe('completed');
    });

    expect(sessionSpy).toHaveBeenCalledTimes(1);
    expect(chunkSpy).toHaveBeenCalledTimes(2);
    expect(finalizeSpy).toHaveBeenCalledWith('sess-video-456');
    expect(pollSpy).toHaveBeenCalledTimes(2);
    expect(result.current.progressPct).toBe(100);
    expect(result.current.timeline).toHaveLength(2);
    expect(result.current.activeIndex).toBe(0);
    expect(onLoadTimelineEvent).toHaveBeenCalledWith(
      tier2Client.SAMPLE_MATCH_TIMELINE[0]
    );
    expect(onAutoCollapse).toHaveBeenCalledTimes(1);
  });

  it('cancelAndReset() during polling cancels pending timers and prevents late completion updates', async () => {
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(true);
    vi.spyOn(tier2Client, 'requestVideoUploadSession').mockResolvedValue({
      session_id: 'sess-cancel-789',
      status: 'staged_v2_preview',
      max_size_bytes: tier2Client.MAX_VIDEO_SIZE_BYTES,
      chunk_count: 1,
      supported_codecs: ['H.264/MP4'],
      pipeline_roadmap: [],
    });
    vi.spyOn(tier2Client, 'uploadVideoChunk').mockResolvedValue({
      session_id: 'sess-cancel-789',
      chunk_idx: 0,
      received_bytes: 512,
      total_received_bytes: 512,
      received_chunks: 1,
      total_chunks: 1,
    });
    vi.spyOn(tier2Client, 'finalizeVideoUpload').mockResolvedValue({
      session_id: 'sess-cancel-789',
      status: 'processing',
      total_bytes: 512,
      total_chunks: 1,
    });

    const pollSpy = vi
      .spyOn(tier2Client, 'pollVideoSession')
      .mockResolvedValueOnce({
        session_id: 'sess-cancel-789',
        status: 'processing',
        progress_pct: 25,
        received_chunks: 1,
        total_chunks: 1,
        events: [],
        error: null,
      })
      .mockResolvedValueOnce({
        session_id: 'sess-cancel-789',
        status: 'completed',
        progress_pct: 100,
        received_chunks: 1,
        total_chunks: 1,
        events: tier2Client.SAMPLE_MATCH_TIMELINE,
        error: null,
      });

    const onLoadTimelineEvent = vi.fn();
    const onAutoCollapse = vi.fn();

    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent,
        onAutoCollapse,
        pollIntervalMs: 500,
      })
    );

    const clip = new File([new Uint8Array(512)], 'rally.mov', {
      type: 'video/quicktime',
    });
    act(() => {
      result.current.selectFile(clip);
    });

    let uploadPromise: Promise<void>;
    act(() => {
      uploadPromise = result.current.uploadAndAnalyze();
    });

    await waitFor(() => {
      expect(result.current.phase).toBe('polling');
      expect(pollSpy).toHaveBeenCalledTimes(1);
    });

    act(() => {
      result.current.cancelAndReset();
    });

    await act(async () => {
      await uploadPromise!;
    });

    expect(result.current.phase).toBe('idle');
    expect(pollSpy).toHaveBeenCalledTimes(1);
    expect(onLoadTimelineEvent).not.toHaveBeenCalled();
    expect(onAutoCollapse).not.toHaveBeenCalled();
  });

  it('defaults cameraAngle to court_level, updates to high_angle, and forwards stored 4-point calibration', async () => {
    const identityMatrix: HomographyMatrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    saveHomography(identityMatrix, [
      { x: 100, y: 120 },
      { x: 540, y: 120 },
      { x: 610, y: 340 },
      { x: 30, y: 340 },
    ]);

    const sessionSpy = vi
      .spyOn(tier2Client, 'requestVideoUploadSession')
      .mockResolvedValueOnce(null);
    vi.spyOn(tier2Client, 'getLastVideoFailureReason').mockReturnValueOnce(
      'server_unreachable'
    );

    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent: vi.fn(),
        language: 'en',
      })
    );

    expect(result.current.cameraAngle).toBe('court_level');
    expect(result.current.isOffline).toBe(false);

    act(() => {
      result.current.setCameraAngle('high_angle');
      result.current.selectFile(
        new File([new Uint8Array(1024)], 'angle.mp4', { type: 'video/mp4' })
      );
    });

    expect(result.current.cameraAngle).toBe('high_angle');

    await act(async () => {
      await result.current.uploadAndAnalyze();
    });

    expect(sessionSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: 'angle.mp4',
        camera_angle: 'high_angle',
        court_calibration_points: [
          [100, 120],
          [540, 120],
          [610, 340],
          [30, 340],
        ],
      }),
      undefined,
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        onWakingUp: expect.any(Function),
      })
    );
    expect(result.current.phase).toBe('failed');
    expect(result.current.errorMessage).toBe(
      t('video.errorServerUnreachable', 'en')
    );
    expect(result.current.errorMessage).not.toBe(
      t('video.errorOffline', 'en')
    );
  });

  it('reacts to browser offline/online events without requiring reload', () => {
    const { result } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent: vi.fn(),
      })
    );
    expect(result.current.isOffline).toBe(false);

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current.isOffline).toBe(true);

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: true,
      });
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current.isOffline).toBe(false);
  });

  it('updates statusMessage to localized video.wakingUp via onWakingUp and aborts signal on cancelAndReset and unmount', async () => {
    let capturedOptions: tier2Client.VideoWakeRetryOptions | undefined;
    const resolvers: Array<
      (value: tier2Client.VideoUploadSessionResponse | null) => void
    > = [];

    vi.spyOn(tier2Client, 'requestVideoUploadSession').mockImplementation(
      (_payload, _baseUrl, options) => {
        capturedOptions = options;
        return new Promise((resolve) => {
          resolvers.push(resolve);
        });
      }
    );

    const { result, unmount } = renderHook(() =>
      useVideoAnalysis({
        onLoadTimelineEvent: vi.fn(),
        language: 'id',
      })
    );

    act(() => {
      result.current.selectFile(
        new File([new Uint8Array(1024)], 'wake.mp4', { type: 'video/mp4' })
      );
    });

    let uploadPromise: Promise<void>;
    act(() => {
      uploadPromise = result.current.uploadAndAnalyze();
    });

    await waitFor(() => {
      expect(capturedOptions?.onWakingUp).toBeDefined();
      expect(capturedOptions?.signal).toBeInstanceOf(AbortSignal);
    });

    act(() => {
      capturedOptions?.onWakingUp?.();
    });
    expect(result.current.statusMessage).toBe(t('video.wakingUp', 'id'));
    expect(capturedOptions?.signal?.aborted).toBe(false);

    // Cancel aborts in-flight wake-up signal
    act(() => {
      result.current.cancelAndReset();
    });
    expect(capturedOptions?.signal?.aborted).toBe(true);

    resolvers.shift()?.(null);
    await act(async () => {
      await uploadPromise!;
    });

    // Start a second upload and verify unmount also aborts the signal
    capturedOptions = undefined;
    act(() => {
      uploadPromise = result.current.uploadAndAnalyze();
    });
    await waitFor(() => {
      expect(capturedOptions?.signal).toBeInstanceOf(AbortSignal);
    });
    const secondSignal = capturedOptions!.signal!;
    expect(secondSignal.aborted).toBe(false);

    unmount();
    expect(secondSignal.aborted).toBe(true);
    resolvers.shift()?.(null);
  });
});
