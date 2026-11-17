import type { Persona } from '../types/tactical';

export const MAX_TELEMETRY_BATCH = 50;
export const MAX_VIDEO_SIZE_BYTES = 52_428_800;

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

export interface VideoUploadSessionRequest {
  filename: string;
  content_type: 'video/mp4' | 'video/quicktime';
  file_size_bytes: number;
  chunk_size_bytes?: number;
  court_calibration_points?: Array<[number, number]>;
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

let telemetryQueue: AnonymousTelemetryEvent[] = [];

function resolveBaseUrl(baseUrl?: string): string {
  const raw =
    baseUrl !== undefined
      ? baseUrl
      : (import.meta.env.VITE_API_BASE_URL ?? '');
  return raw.trim().replace(/\/+$/, '');
}

export function isTier2Configured(baseUrl?: string): boolean {
  return resolveBaseUrl(baseUrl).length > 0;
}

export function canAttemptNetwork(baseUrl?: string): boolean {
  if (!isTier2Configured(baseUrl)) {
    return false;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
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

export async function requestVideoUploadSession(
  payload: VideoUploadSessionRequest,
  baseUrl?: string
): Promise<VideoUploadSessionResponse | null> {
  if (
    payload.file_size_bytes <= 0 ||
    payload.file_size_bytes > MAX_VIDEO_SIZE_BYTES
  ) {
    return null;
  }
  if (!canAttemptNetwork(baseUrl)) {
    return null;
  }
  const url = `${resolveBaseUrl(baseUrl)}/api/v1/video/upload-session`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as VideoUploadSessionResponse;
  } catch {
    return null;
  }
}
