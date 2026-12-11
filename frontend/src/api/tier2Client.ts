import type { Persona } from '../types/tactical';

export const MAX_TELEMETRY_BATCH = 50;
export const MAX_VIDEO_SIZE_BYTES = 52_428_800;
export const DEFAULT_WAKE_BUDGET_MS = 45_000;
export const DEFAULT_WAKE_RETRY_DELAY_MS = 3_000;
export const DEFAULT_UPLOAD_SESSION_TIMEOUT_MS = 8_000;

export interface VideoWakeRetryOptions {
  onWakingUp?: () => void;
  wakeBudgetMs?: number;
  retryDelayMs?: number;
  attemptTimeoutMs?: number;
  signal?: AbortSignal;
}

export interface ModelLatestMeta {
  model_version: string;
  created_at_utc: string;
  quantized: boolean;
  total_onnx_bytes: number;
  total_onnx_mb: number;
  size_budget_mb: number;
}

export interface AnonymousTelemetryEvent {
  persona: Persona;
  incoming_stroke_code: number;
  recommended_stroke_code: number;
  ball_round: number;
  inference_ms: number | null;
  offline_mode: boolean;
}

export type VideoCameraAngle = 'court_level' | 'high_angle';

export type VideoFailureReason =
  | 'offline'
  | 'server_unreachable'
  | 'invalid_file'
  | 'processing_failed';

export interface VideoUploadSessionRequest {
  filename: string;
  content_type: 'video/mp4' | 'video/quicktime';
  file_size_bytes: number;
  chunk_size_bytes?: number;
  court_calibration_points?: Array<[number, number]>;
  camera_angle?: VideoCameraAngle;
}

export interface PipelineStage {
  stage: string;
  component: string;
  description: string;
}

export interface VideoUploadSessionResponse {
  session_id: string;
  status: 'staged_v2_preview';
  max_size_bytes: number;
  chunk_count: number;
  supported_codecs: string[];
  pipeline_roadmap: PipelineStage[];
}

export interface VideoTimelineEvent {
  event_id: number;
  timestamp_s: number;
  ball_round: number;
  incoming_core_type_code: number;
  player_x_m: number;
  player_y_m: number;
  opponent_x_m: number;
  opponent_y_m: number;
  incoming_landing_x_m: number;
  incoming_landing_y_m: number;
  incoming_landing_zone: number;
  confidence: number;
}

export interface VideoChunkUploadResponse {
  session_id: string;
  chunk_idx: number;
  received_bytes: number;
  total_received_bytes: number;
  received_chunks: number;
  total_chunks: number;
}

export interface VideoFinalizeResponse {
  session_id: string;
  status: 'processing';
  total_bytes: number;
  total_chunks: number;
}

export type VideoSessionStatus =
  | 'staged'
  | 'uploading'
  | 'processing'
  | 'completed'
  | 'failed';

export interface VideoSessionStatusResponse {
  session_id: string;
  status: VideoSessionStatus;
  progress_pct: number;
  received_chunks: number;
  total_chunks: number;
  events: VideoTimelineEvent[];
  error: string | null;
}

export const SAMPLE_MATCH_TIMELINE: VideoTimelineEvent[] = [
  {
    event_id: 1,
    timestamp_s: 1.2,
    ball_round: 1,
    incoming_core_type_code: 10, // serve start
    player_x_m: 2.59,
    player_y_m: 9.8,
    opponent_x_m: 2.59,
    opponent_y_m: 3.6,
    incoming_landing_x_m: 2.35,
    incoming_landing_y_m: 8.75,
    incoming_landing_zone: 2,
    confidence: 0.94,
  },
  {
    event_id: 2,
    timestamp_s: 3.4,
    ball_round: 3,
    incoming_core_type_code: 2, // clear
    player_x_m: 1.25,
    player_y_m: 12.1,
    opponent_x_m: 2.65,
    opponent_y_m: 3.3,
    incoming_landing_x_m: 1.15,
    incoming_landing_y_m: 12.4,
    incoming_landing_zone: 7,
    confidence: 0.91,
  },
  {
    event_id: 3,
    timestamp_s: 5.1,
    ball_round: 5,
    incoming_core_type_code: 1, // drop
    player_x_m: 3.85,
    player_y_m: 7.9,
    opponent_x_m: 2.55,
    opponent_y_m: 3.1,
    incoming_landing_x_m: 4.1,
    incoming_landing_y_m: 7.65,
    incoming_landing_zone: 3,
    confidence: 0.89,
  },
  {
    event_id: 4,
    timestamp_s: 7.3,
    ball_round: 7,
    incoming_core_type_code: 0, // smash
    player_x_m: 1.9,
    player_y_m: 10.6,
    opponent_x_m: 2.9,
    opponent_y_m: 2.4,
    incoming_landing_x_m: 1.75,
    incoming_landing_y_m: 10.9,
    incoming_landing_zone: 4,
    confidence: 0.92,
  },
];

let telemetryQueue: AnonymousTelemetryEvent[] = [];
let lastVideoFailureReason: VideoFailureReason | null = null;

export function getLastVideoFailureReason(): VideoFailureReason | null {
  return lastVideoFailureReason;
}

export function isDeviceOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function classifyHttpFailure(status: number): VideoFailureReason {
  if (status === 400 || status === 413 || status === 415 || status === 422) {
    return 'invalid_file';
  }
  if (status === 404 || status === 502 || status === 503 || status === 504) {
    return 'server_unreachable';
  }
  if (status >= 500) {
    return 'processing_failed';
  }
  return 'server_unreachable';
}

function resolveBaseUrl(baseUrl?: string): string {
  const raw =
    baseUrl !== undefined
      ? baseUrl
      : (import.meta.env.VITE_API_BASE_URL ?? '');
  return raw.trim().replace(/\/+$/, '');
}

export function isTier2Configured(baseUrl?: string): boolean {
  if (baseUrl !== undefined && baseUrl.trim().length === 0) {
    return false;
  }
  return true;
}

export function canAttemptNetwork(baseUrl?: string): boolean {
  if (isDeviceOffline()) {
    return false;
  }
  if (baseUrl !== undefined && baseUrl.trim().length === 0) {
    return false;
  }
  return true;
}

export async function checkLatestModel(
  baseUrl?: string
): Promise<ModelLatestMeta | null> {
  if (!canAttemptNetwork(baseUrl)) {
    return null;
  }
  const url = `${resolveBaseUrl(baseUrl)}/api/v1/model/latest`;
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ModelLatestMeta;
  } catch {
    return null;
  }
}

export function queueTelemetryEvent(
  event: AnonymousTelemetryEvent,
  enabled: boolean
): void {
  if (!enabled) {
    return;
  }
  if (telemetryQueue.length >= MAX_TELEMETRY_BATCH) {
    telemetryQueue.shift();
  }
  telemetryQueue.push(event);
}

export function getQueuedTelemetryCount(): number {
  return telemetryQueue.length;
}

export function clearTelemetryQueue(): void {
  telemetryQueue = [];
}

export function flushTelemetryBeacon(baseUrl?: string): boolean {
  if (telemetryQueue.length === 0 || !canAttemptNetwork(baseUrl)) {
    return false;
  }
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.sendBeacon !== 'function'
  ) {
    return false;
  }

  const eventsToSend = telemetryQueue.slice(0, MAX_TELEMETRY_BATCH);
  const url = `${resolveBaseUrl(baseUrl)}/api/v1/telemetry/batch`;
  try {
    const body = new Blob([JSON.stringify({ events: eventsToSend })], {
      type: 'application/json',
    });
    const sent = navigator.sendBeacon(url, body);
    if (sent) {
      telemetryQueue = [];
    }
    return sent;
  } catch {
    return false;
  }
}

function isColdStartStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) {
    return Promise.resolve(false);
  }
  if (ms <= 0) {
    return Promise.resolve(true);
  }
  return new Promise<boolean>((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function createAttemptSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal
): { signal: AbortSignal; cleanup: () => void } {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) {
    return { signal: timeoutSignal, cleanup: () => {} };
  }
  if (typeof AbortSignal.any === 'function') {
    return {
      signal: AbortSignal.any([timeoutSignal, externalSignal]),
      cleanup: () => {},
    };
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (timeoutSignal.aborted || externalSignal.aborted) {
    controller.abort();
    return { signal: controller.signal, cleanup: () => {} };
  }
  timeoutSignal.addEventListener('abort', onAbort, { once: true });
  externalSignal.addEventListener('abort', onAbort, { once: true });
  return {
    signal: controller.signal,
    cleanup: () => {
      timeoutSignal.removeEventListener('abort', onAbort);
      externalSignal.removeEventListener('abort', onAbort);
    },
  };
}

export async function requestVideoUploadSession(
  payload: VideoUploadSessionRequest,
  baseUrl?: string,
  options?: VideoWakeRetryOptions
): Promise<VideoUploadSessionResponse | null> {
  lastVideoFailureReason = null;
  if (
    payload.file_size_bytes <= 0 ||
    payload.file_size_bytes > MAX_VIDEO_SIZE_BYTES
  ) {
    lastVideoFailureReason = 'invalid_file';
    return null;
  }
  if (!canAttemptNetwork(baseUrl)) {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
  if (options?.signal?.aborted) {
    lastVideoFailureReason = 'server_unreachable';
    return null;
  }

  const url = `${resolveBaseUrl(baseUrl)}/api/v1/video/upload-session`;
  const wakeBudgetMs = Math.max(
    0,
    options?.wakeBudgetMs ?? DEFAULT_WAKE_BUDGET_MS
  );
  const retryDelayMs = Math.max(
    0,
    options?.retryDelayMs ?? DEFAULT_WAKE_RETRY_DELAY_MS
  );
  const attemptTimeoutMs = Math.max(
    1,
    options?.attemptTimeoutMs ?? DEFAULT_UPLOAD_SESSION_TIMEOUT_MS
  );
  const startedAt = Date.now();
  let notifiedWaking = false;

  while (true) {
    if (options?.signal?.aborted) {
      lastVideoFailureReason = 'server_unreachable';
      return null;
    }
    if (isDeviceOffline()) {
      lastVideoFailureReason = 'offline';
      return null;
    }

    const attempt = createAttemptSignal(attemptTimeoutMs, options?.signal);
    let shouldRetry = false;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: attempt.signal,
      });
      if (response.ok) {
        lastVideoFailureReason = null;
        return (await response.json()) as VideoUploadSessionResponse;
      }
      lastVideoFailureReason = classifyHttpFailure(response.status);
      if (!isColdStartStatus(response.status)) {
        return null;
      }
      shouldRetry = true;
    } catch {
      if (options?.signal?.aborted) {
        lastVideoFailureReason = 'server_unreachable';
        return null;
      }
      if (isDeviceOffline()) {
        lastVideoFailureReason = 'offline';
        return null;
      }
      lastVideoFailureReason = 'server_unreachable';
      shouldRetry = true;
    } finally {
      attempt.cleanup();
    }

    if (!shouldRetry || options?.signal?.aborted || isDeviceOffline()) {
      return null;
    }

    const remainingMs = wakeBudgetMs - (Date.now() - startedAt);
    if (remainingMs <= 0) {
      return null;
    }

    if (!notifiedWaking) {
      notifiedWaking = true;
      options?.onWakingUp?.();
      if (options?.signal?.aborted) {
        return null;
      }
    }

    const slept = await sleepWithAbort(
      Math.min(retryDelayMs, remainingMs),
      options?.signal
    );
    if (!slept) {
      return null;
    }
  }
}

export async function uploadVideoChunk(
  sessionId: string,
  chunkIdx: number,
  chunkBlob: Blob,
  baseUrl?: string
): Promise<VideoChunkUploadResponse | null> {
  lastVideoFailureReason = null;
  if (!canAttemptNetwork(baseUrl)) {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
  const url = `${resolveBaseUrl(baseUrl)}/api/v1/video/upload-session/${encodeURIComponent(sessionId)}/chunks/${chunkIdx}`;
  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: chunkBlob,
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      lastVideoFailureReason = classifyHttpFailure(response.status);
      return null;
    }
    return (await response.json()) as VideoChunkUploadResponse;
  } catch {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
}

export async function finalizeVideoUpload(
  sessionId: string,
  baseUrl?: string
): Promise<VideoFinalizeResponse | null> {
  lastVideoFailureReason = null;
  if (!canAttemptNetwork(baseUrl)) {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
  const url = `${resolveBaseUrl(baseUrl)}/api/v1/video/upload-session/${encodeURIComponent(sessionId)}/finalize`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      lastVideoFailureReason = classifyHttpFailure(response.status);
      return null;
    }
    return (await response.json()) as VideoFinalizeResponse;
  } catch {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
}

export async function pollVideoSession(
  sessionId: string,
  baseUrl?: string
): Promise<VideoSessionStatusResponse | null> {
  lastVideoFailureReason = null;
  if (!canAttemptNetwork(baseUrl)) {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
  const url = `${resolveBaseUrl(baseUrl)}/api/v1/video/sessions/${encodeURIComponent(sessionId)}`;
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      lastVideoFailureReason = classifyHttpFailure(response.status);
      return null;
    }
    const data = (await response.json()) as VideoSessionStatusResponse;
    if (data.status === 'failed') {
      lastVideoFailureReason = 'processing_failed';
    }
    return data;
  } catch {
    lastVideoFailureReason = isDeviceOffline()
      ? 'offline'
      : 'server_unreachable';
    return null;
  }
}
