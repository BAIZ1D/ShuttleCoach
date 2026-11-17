import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_TELEMETRY_BATCH,
  MAX_VIDEO_SIZE_BYTES,
  checkLatestModel,
  clearTelemetryQueue,
  flushTelemetryBeacon,
  getQueuedTelemetryCount,
  queueTelemetryEvent,
  requestVideoUploadSession,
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
        'https://api.example.com'
      )
    ).resolves.toBeNull();
  });
});
