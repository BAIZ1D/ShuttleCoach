import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_TELEMETRY_BATCH,
  MAX_VIDEO_SIZE_BYTES,
  canAttemptNetwork,
  checkLatestModel,
  clearTelemetryQueue,
  finalizeVideoUpload,
  flushTelemetryBeacon,
  getLastVideoFailureReason,
  getQueuedTelemetryCount,
  isDeviceOffline,
  isTier2Configured,
  pollVideoSession,
  queueTelemetryEvent,
  requestVideoUploadSession,
  SAMPLE_MATCH_TIMELINE,
  uploadVideoChunk,
  type AnonymousTelemetryEvent,
} from './tier2Client';

function makeEvent(ballRound = 1): AnonymousTelemetryEvent {
  return {
    persona: 'INA',
    incoming_stroke_code: 2,
    recommended_stroke_code: 4,
    ball_round: ballRound,
    inference_ms: 11.2,
    offline_mode: false,
  };
}

describe('tier2Client', () => {
  const originalFetch = globalThis.fetch;
  const originalOnLine = navigator.onLine;
  const originalSendBeacon = navigator.sendBeacon;

  beforeEach(() => {
    clearTelemetryQueue();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    clearTelemetryQueue();
    globalThis.fetch = originalFetch;
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: originalOnLine,
    });
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      value: originalSendBeacon,
    });
  });

  it('silently no-ops with zero network calls when baseUrl is empty or navigator is offline', async () => {
    const fetchSpy = vi.fn();
    const beaconSpy = vi.fn(() => true);
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      value: beaconSpy,
    });

    queueTelemetryEvent(makeEvent(1), true);
    expect(getQueuedTelemetryCount()).toBe(1);

    // Empty baseUrl
    await expect(checkLatestModel('')).resolves.toBeNull();
    expect(flushTelemetryBeacon('')).toBe(false);
    await expect(
      requestVideoUploadSession(
        {
          filename: 'rally.mp4',
          content_type: 'video/mp4',
          file_size_bytes: 1024,
        },
        ''
      )
    ).resolves.toBeNull();

    // Offline with configured baseUrl
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });

    await expect(checkLatestModel('https://api.example.com')).resolves.toBeNull();
    expect(flushTelemetryBeacon('https://api.example.com')).toBe(false);
    await expect(
      requestVideoUploadSession(
        {
          filename: 'rally.mp4',
          content_type: 'video/mp4',
          file_size_bytes: 1024,
        },
        'https://api.example.com'
      )
    ).resolves.toBeNull();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(beaconSpy).not.toHaveBeenCalled();
  });

  it('calls GET /api/v1/model/latest with AbortSignal.timeout(2500) and returns null on network error', async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');
    const mockMeta = {
      model_version: '1.2.0',
      created_at_utc: '2026-11-17T00:00:00Z',
      quantized: true,
      total_onnx_bytes: 204800,
      total_onnx_mb: 0.2,
      size_budget_mb: 1.0,
    };

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockMeta,
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await checkLatestModel('https://api.example.com/');
    expect(result).toEqual(mockMeta);
    expect(timeoutSpy).toHaveBeenCalledWith(2500);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/model/latest',
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );

    fetchMock.mockRejectedValueOnce(new Error('Network timeout'));
    await expect(checkLatestModel('https://api.example.com')).resolves.toBeNull();
  });

  it('buffers <= 50 events only when enabled and flushes via navigator.sendBeacon', async () => {
    const beaconSpy = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      value: beaconSpy,
    });

    // Disabled -> ignored
    queueTelemetryEvent(makeEvent(1), false);
    expect(getQueuedTelemetryCount()).toBe(0);

    // Enabled -> capped at MAX_TELEMETRY_BATCH (50)
    for (let i = 1; i <= MAX_TELEMETRY_BATCH + 10; i += 1) {
      queueTelemetryEvent(makeEvent(i), true);
    }
    expect(getQueuedTelemetryCount()).toBe(MAX_TELEMETRY_BATCH);

    const flushed = flushTelemetryBeacon('https://api.example.com');
    expect(flushed).toBe(true);
    expect(getQueuedTelemetryCount()).toBe(0);
    expect(beaconSpy).toHaveBeenCalledTimes(1);

    const [url, body] = beaconSpy.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe('https://api.example.com/api/v1/telemetry/batch');
    expect(body).toBeInstanceOf(Blob);
    expect(body.type).toBe('application/json');

    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(body);
    });
    const parsed = JSON.parse(text);
    expect(parsed.events).toHaveLength(MAX_TELEMETRY_BATCH);
    expect(parsed.events[0].ball_round).toBe(11);
  });

  it('validates file_size_bytes <= 50MB client-side and handles unreachable backend gracefully', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // Oversized -> rejected client-side without fetch
    await expect(
      requestVideoUploadSession(
        {
          filename: 'too-big.mp4',
          content_type: 'video/mp4',
          file_size_bytes: MAX_VIDEO_SIZE_BYTES + 1,
        },
        'https://api.example.com'
      )
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    // Valid -> posts and returns response
    const staged = {
      session_id: '00000000-0000-4000-8000-000000000001',
      status: 'staged_v2_preview' as const,
      max_size_bytes: MAX_VIDEO_SIZE_BYTES,
      chunk_count: 12,
      supported_codecs: ['H.264/MP4'],
      pipeline_roadmap: [
        {
          stage: '1_shuttle_tracking',
          component: 'TrackNet',
          description: 'Shuttle tracking',
        },
      ],
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => staged,
    });

    const ok = await requestVideoUploadSession(
      {
        filename: 'rally-sample.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 12_582_912,
        chunk_size_bytes: 1_048_576,
      },
      'https://api.example.com'
    );
    expect(ok).toEqual(staged);

    // Unreachable backend -> returns null without throwing
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await expect(
      requestVideoUploadSession(
        {
          filename: 'rally-sample.mp4',
          content_type: 'video/mp4',
          file_size_bytes: 12_582_912,
        },
        'https://api.example.com',
        { wakeBudgetMs: 0 }
      )
    ).resolves.toBeNull();
  });

  it('uploadVideoChunk sends PUT octet-stream, handles offline/non-OK, and returns response on 200', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const chunkBlob = new Blob([new Uint8Array([1, 2, 3, 4])], {
      type: 'application/octet-stream',
    });

    // Unconfigured baseUrl -> null, no fetch
    await expect(
      uploadVideoChunk('sess-1', 0, chunkBlob, '')
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    // Non-OK response -> null
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400 });
    await expect(
      uploadVideoChunk('sess-1', 0, chunkBlob, 'https://api.example.com')
    ).resolves.toBeNull();

    // 200 OK -> returns VideoChunkUploadResponse
    const chunkRes = {
      session_id: 'sess-1',
      chunk_idx: 0,
      received_bytes: 4,
      total_received_bytes: 4,
      received_chunks: 1,
      total_chunks: 2,
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => chunkRes,
    });

    const result = await uploadVideoChunk(
      'sess-1',
      0,
      chunkBlob,
      'https://api.example.com/'
    );
    expect(result).toEqual(chunkRes);
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.example.com/api/v1/video/upload-session/sess-1/chunks/0',
      expect.objectContaining({
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: chunkBlob,
        signal: expect.any(AbortSignal),
      })
    );
  });

  it('finalizeVideoUpload sends POST and pollVideoSession sends GET', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // Offline -> both return null without fetch
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    await expect(
      finalizeVideoUpload('sess-1', 'https://api.example.com')
    ).resolves.toBeNull();
    await expect(
      pollVideoSession('sess-1', 'https://api.example.com')
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });

    const finalizeRes = {
      session_id: 'sess-1',
      status: 'processing' as const,
      total_bytes: 1024,
      total_chunks: 1,
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => finalizeRes,
    });
    await expect(
      finalizeVideoUpload('sess-1', 'https://api.example.com')
    ).resolves.toEqual(finalizeRes);
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.example.com/api/v1/video/upload-session/sess-1/finalize',
      expect.objectContaining({
        method: 'POST',
        signal: expect.any(AbortSignal),
      })
    );

    const pollRes = {
      session_id: 'sess-1',
      status: 'completed' as const,
      progress_pct: 100,
      received_chunks: 1,
      total_chunks: 1,
      events: SAMPLE_MATCH_TIMELINE,
      error: null,
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => pollRes,
    });
    await expect(
      pollVideoSession('sess-1', 'https://api.example.com')
    ).resolves.toEqual(pollRes);
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://api.example.com/api/v1/video/sessions/sess-1',
      expect.objectContaining({
        method: 'GET',
        signal: expect.any(AbortSignal),
      })
    );
  });

  it('SAMPLE_MATCH_TIMELINE provides >= 3 valid BWF singles events', () => {
    expect(SAMPLE_MATCH_TIMELINE.length).toBeGreaterThanOrEqual(3);
    for (const ev of SAMPLE_MATCH_TIMELINE) {
      expect(ev.event_id).toBeGreaterThanOrEqual(1);
      expect(ev.ball_round).toBeGreaterThanOrEqual(1);
      expect(ev.incoming_core_type_code).toBeGreaterThanOrEqual(0);
      expect(ev.incoming_core_type_code).toBeLessThanOrEqual(10);
      expect(ev.player_x_m).toBeGreaterThanOrEqual(0);
      expect(ev.player_x_m).toBeLessThanOrEqual(5.18);
      expect(ev.player_y_m).toBeGreaterThanOrEqual(0);
      expect(ev.player_y_m).toBeLessThanOrEqual(13.4);
      expect(ev.opponent_x_m).toBeGreaterThanOrEqual(0);
      expect(ev.opponent_x_m).toBeLessThanOrEqual(5.18);
      expect(ev.opponent_y_m).toBeGreaterThanOrEqual(0);
      expect(ev.opponent_y_m).toBeLessThanOrEqual(13.4);
      expect(ev.incoming_landing_x_m).toBeGreaterThanOrEqual(0);
      expect(ev.incoming_landing_x_m).toBeLessThanOrEqual(5.18);
      expect(ev.incoming_landing_y_m).toBeGreaterThanOrEqual(0);
      expect(ev.incoming_landing_y_m).toBeLessThanOrEqual(13.4);
      expect(ev.incoming_landing_zone).toBeGreaterThanOrEqual(1);
      expect(ev.incoming_landing_zone).toBeLessThanOrEqual(9);
      expect(ev.confidence).toBeGreaterThan(0);
      expect(ev.confidence).toBeLessThanOrEqual(1);
    }
  });

  it('allows same-origin /api/v1/... fallback online when baseUrl is undefined and forwards camera_angle', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session_id: 'same-origin-1',
        status: 'staged_v2_preview',
        max_size_bytes: MAX_VIDEO_SIZE_BYTES,
        chunk_count: 1,
        supported_codecs: ['H.264/MP4'],
        pipeline_roadmap: [],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');

    vi.stubEnv('VITE_API_BASE_URL', '');
    try {
      expect(isDeviceOffline()).toBe(false);
      expect(isTier2Configured()).toBe(true);
      expect(canAttemptNetwork()).toBe(true);
      expect(isTier2Configured('')).toBe(false);
      expect(canAttemptNetwork('')).toBe(false);

      const res = await requestVideoUploadSession({
        filename: 'court-level.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 2048,
        camera_angle: 'high_angle',
      });

      expect(res?.session_id).toBe('same-origin-1');
      expect(getLastVideoFailureReason()).toBeNull();
      expect(timeoutSpy).toHaveBeenCalledWith(8000);
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/v1/video/upload-session',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"camera_angle":"high_angle"'),
        })
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('classifies structured VideoFailureReason across offline, invalid_file, server_unreachable, and processing_failed', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // 1. Offline
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    expect(isDeviceOffline()).toBe(true);
    expect(canAttemptNetwork()).toBe(false);
    await expect(
      requestVideoUploadSession({
        filename: 'offline.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 1024,
      })
    ).resolves.toBeNull();
    expect(getLastVideoFailureReason()).toBe('offline');

    // Back online
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });

    // 2. invalid_file (size violation + HTTP 413/415/422/400)
    await expect(
      requestVideoUploadSession({
        filename: 'huge.mp4',
        content_type: 'video/mp4',
        file_size_bytes: MAX_VIDEO_SIZE_BYTES + 10,
      })
    ).resolves.toBeNull();
    expect(getLastVideoFailureReason()).toBe('invalid_file');

    for (const status of [400, 413, 415, 422]) {
      fetchMock.mockResolvedValueOnce({ ok: false, status });
      await expect(
        requestVideoUploadSession({
          filename: 'bad.mp4',
          content_type: 'video/mp4',
          file_size_bytes: 1024,
        })
      ).resolves.toBeNull();
      expect(getLastVideoFailureReason()).toBe('invalid_file');
    }

    // 3. server_unreachable (fetch throw + HTTP 404/502/503/504)
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(
      requestVideoUploadSession(
        {
          filename: 'net.mp4',
          content_type: 'video/mp4',
          file_size_bytes: 1024,
        },
        undefined,
        { wakeBudgetMs: 0 }
      )
    ).resolves.toBeNull();
    expect(getLastVideoFailureReason()).toBe('server_unreachable');

    for (const status of [404, 502, 503, 504]) {
      fetchMock.mockResolvedValueOnce({ ok: false, status });
      await expect(finalizeVideoUpload('sess-1')).resolves.toBeNull();
      expect(getLastVideoFailureReason()).toBe('server_unreachable');
    }

    // 4. processing_failed (HTTP 500 + poll status === 'failed')
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 });
    await expect(
      uploadVideoChunk(
        'sess-1',
        0,
        new Blob([new Uint8Array([1, 2])], { type: 'application/octet-stream' })
      )
    ).resolves.toBeNull();
    expect(getLastVideoFailureReason()).toBe('processing_failed');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session_id: 'sess-1',
        status: 'failed',
        progress_pct: 100,
        received_chunks: 1,
        total_chunks: 1,
        events: [],
        error: 'decode error',
      }),
    });
    const failedPoll = await pollVideoSession('sess-1');
    expect(failedPoll?.status).toBe('failed');
    expect(getLastVideoFailureReason()).toBe('processing_failed');
  });

  it('retries on 502/503/504 and transient network errors while online, calls onWakingUp once, and resolves on 201', async () => {
    const staged = {
      session_id: 'cold-start-ok',
      status: 'staged_v2_preview' as const,
      max_size_bytes: MAX_VIDEO_SIZE_BYTES,
      chunk_count: 1,
      supported_codecs: ['H.264/MP4'],
      pipeline_roadmap: [],
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockRejectedValueOnce(new TypeError('Network timeout'))
      .mockResolvedValueOnce({ ok: false, status: 502 })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => staged,
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const onWakingUp = vi.fn();
    const result = await requestVideoUploadSession(
      {
        filename: 'cold-start.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 2048,
      },
      'https://ba1z1d-shuttlecoach-api.hf.space',
      {
        onWakingUp,
        wakeBudgetMs: 2_000,
        retryDelayMs: 5,
        attemptTimeoutMs: 500,
      }
    );

    expect(result).toEqual(staged);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(onWakingUp).toHaveBeenCalledTimes(1);
    expect(getLastVideoFailureReason()).toBeNull();
  });

  it('never retries on 4xx validation errors or offline state', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    for (const status of [400, 413, 415, 422]) {
      fetchMock.mockReset();
      fetchMock.mockResolvedValueOnce({ ok: false, status });
      const onWakingUp = vi.fn();
      const res = await requestVideoUploadSession(
        {
          filename: 'bad.mp4',
          content_type: 'video/mp4',
          file_size_bytes: 1024,
        },
        'https://ba1z1d-shuttlecoach-api.hf.space',
        { onWakingUp, wakeBudgetMs: 1_000, retryDelayMs: 5 }
      );
      expect(res).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(onWakingUp).not.toHaveBeenCalled();
      expect(getLastVideoFailureReason()).toBe('invalid_file');
    }

    fetchMock.mockReset();
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    const onWakingUpOffline = vi.fn();
    const offlineRes = await requestVideoUploadSession(
      {
        filename: 'offline.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 1024,
      },
      'https://ba1z1d-shuttlecoach-api.hf.space',
      { onWakingUp: onWakingUpOffline, wakeBudgetMs: 1_000, retryDelayMs: 5 }
    );
    expect(offlineRes).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onWakingUpOffline).not.toHaveBeenCalled();
    expect(getLastVideoFailureReason()).toBe('offline');
  });

  it('stops retrying when wakeBudgetMs is exhausted or AbortSignal is aborted', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const onWakingUp = vi.fn();
    const budgetRes = await requestVideoUploadSession(
      {
        filename: 'budget.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 1024,
      },
      'https://ba1z1d-shuttlecoach-api.hf.space',
      { onWakingUp, wakeBudgetMs: 30, retryDelayMs: 15 }
    );
    expect(budgetRes).toBeNull();
    expect(onWakingUp).toHaveBeenCalledTimes(1);
    expect(getLastVideoFailureReason()).toBe('server_unreachable');

    // Abort mid-sleep
    fetchMock.mockClear();
    const controller = new AbortController();
    const abortPromise = requestVideoUploadSession(
      {
        filename: 'abort.mp4',
        content_type: 'video/mp4',
        file_size_bytes: 1024,
      },
      'https://ba1z1d-shuttlecoach-api.hf.space',
      {
        wakeBudgetMs: 5_000,
        retryDelayMs: 2_000,
        signal: controller.signal,
        onWakingUp: () => {
          controller.abort();
        },
      }
    );
    await expect(abortPromise).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
