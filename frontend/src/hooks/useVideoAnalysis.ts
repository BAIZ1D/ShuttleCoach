import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_VIDEO_SIZE_BYTES,
  SAMPLE_MATCH_TIMELINE,
  canAttemptNetwork,
  finalizeVideoUpload,
  getLastVideoFailureReason,
  pollVideoSession,
  requestVideoUploadSession,
  uploadVideoChunk,
  type VideoCameraAngle,
  type VideoFailureReason,
  type VideoTimelineEvent,
} from '../api/tier2Client';
import { t } from '../i18n/translations';
import { loadStoredHomography } from '../perception/homography';
import type { Language } from '../types/tactical';

export type VideoAnalysisPhase =
  | 'idle'
  | 'uploading'
  | 'finalizing'
  | 'polling'
  | 'completed'
  | 'failed';

export interface UseVideoAnalysisOptions {
  onLoadTimelineEvent: (event: VideoTimelineEvent) => void;
  onAutoCollapse?: () => void;
  pollIntervalMs?: number;
  language?: Language;
}

const DEFAULT_CHUNK_SIZE_BYTES = 1_048_576; // 1 MB
const MAX_POLL_ATTEMPTS = 60;

export const LOCAL_VIDEO_COPY: Record<
  Language,
  {
    offlineNotice: (sampleBtn: string) => string;
    selectedPrefix: string;
    sampleLoaded: string;
    uploadingStep: (idx: number, total: number) => string;
    finalizingStep: string;
    shotMeta: (seconds: string, round: number, pct: number) => string;
  }
> = {
  en: {
    offlineNotice: (sampleBtn) =>
      `Online video analysis is unavailable offline. Use "${sampleBtn}" below.`,
    selectedPrefix: 'Selected',
    sampleLoaded: 'Loaded built-in sample rally timeline (offline).',
    uploadingStep: (idx, total) => `Uploading clip (${idx}/${total})…`,
    finalizingStep: 'Preparing rally analysis…',
    shotMeta: (seconds, round, pct) => `${seconds}s · Shot #${round} · ${pct}%`,
  },
  id: {
    offlineNotice: (sampleBtn) =>
      `Analisis video online tidak tersedia saat offline. Gunakan "${sampleBtn}" di bawah.`,
    selectedPrefix: 'Dipilih',
    sampleLoaded: 'Contoh reli bawaan berhasil dimuat (offline).',
    uploadingStep: (idx, total) => `Mengunggah klip (${idx}/${total})…`,
    finalizingStep: 'Menyiapkan analisis reli…',
    shotMeta: (seconds, round, pct) =>
      `${seconds}d · Pukulan #${round} · ${pct}%`,
  },
  ms: {
    offlineNotice: (sampleBtn) =>
      `Analisis video dalam talian tidak tersedia di luar talian. Gunakan "${sampleBtn}" di bawah.`,
    selectedPrefix: 'Dipilih',
    sampleLoaded: 'Contoh rali terbina dalam dimuatkan (luar talian).',
    uploadingStep: (idx, total) => `Memuat naik klip (${idx}/${total})…`,
    finalizingStep: 'Menyediakan analisis rali…',
    shotMeta: (seconds, round, pct) =>
      `${seconds}s · Pukulan #${round} · ${pct}%`,
  },
  th: {
    offlineNotice: (sampleBtn) =>
      `ไม่สามารถวิเคราะห์วิดีโอออนไลน์ขณะออฟไลน์ได้ กรุณาใช้ "${sampleBtn}" ด้านล่าง`,
    selectedPrefix: 'ไฟล์ที่เลือก',
    sampleLoaded: 'โหลดตัวอย่างแรลลี่ออฟไลน์เรียบร้อยแล้ว',
    uploadingStep: (idx, total) => `กำลังอัปโหลดคลิป (${idx}/${total})…`,
    finalizingStep: 'กำลังเตรียมการวิเคราะห์แรลลี่…',
    shotMeta: (seconds, round, pct) =>
      `${seconds} วิ · ลูกที่ ${round} · ${pct}%`,
  },
};

function isSupportedVideoFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return lowerName.endsWith('.mp4') || lowerName.endsWith('.mov');
}

function getContentType(file: File): 'video/mp4' | 'video/quicktime' {
  return file.name.toLowerCase().endsWith('.mov')
    ? 'video/quicktime'
    : 'video/mp4';
}

function mapFailureToMessage(
  reason: VideoFailureReason | null,
  lang: Language
): string {
  switch (reason) {
    case 'offline':
      return t('video.errorOffline', lang);
    case 'server_unreachable':
      return t('video.errorServerUnreachable', lang);
    case 'invalid_file':
      return t('video.errorInvalidFile', lang);
    case 'processing_failed':
    default:
      return t('video.errorProcessingFailed', lang);
  }
}

export function useVideoAnalysis({
  onLoadTimelineEvent,
  onAutoCollapse,
  pollIntervalMs = 500,
  language = 'en',
}: UseVideoAnalysisOptions) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<VideoAnalysisPhase>('idle');
  const [progressPct, setProgressPct] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<VideoTimelineEvent[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [cameraAngle, setCameraAngle] =
    useState<VideoCameraAngle>('court_level');
  const [browserOffline, setBrowserOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleOnline = () => setBrowserOffline(false);
    const handleOffline = () => setBrowserOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const onLoadTimelineEventRef = useRef(onLoadTimelineEvent);
  const onAutoCollapseRef = useRef(onAutoCollapse);
  onLoadTimelineEventRef.current = onLoadTimelineEvent;
  onAutoCollapseRef.current = onAutoCollapse;

  const cancelledRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollResolveRef = useRef<(() => void) | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  const abortUploadRequest = useCallback(() => {
    if (uploadAbortRef.current !== null) {
      uploadAbortRef.current.abort();
      uploadAbortRef.current = null;
    }
  }, []);

  const clearPendingPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (pollResolveRef.current !== null) {
      const resolve = pollResolveRef.current;
      pollResolveRef.current = null;
      resolve();
    }
  }, []);

  // Unmount cleanup ONLY (do NOT cancel on minimize per D-08)
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      abortUploadRequest();
      clearPendingPollTimer();
    };
  }, [abortUploadRequest, clearPendingPollTimer]);

  const copy = LOCAL_VIDEO_COPY[language] ?? LOCAL_VIDEO_COPY.en;
  const isBusy =
    phase === 'uploading' || phase === 'finalizing' || phase === 'polling';
  const isOffline = browserOffline || !canAttemptNetwork();
  const activeEvent =
    activeIndex !== null ? (timeline[activeIndex] ?? null) : null;
  const canStepPrev = activeIndex !== null && activeIndex > 0;
  const canStepNext =
    activeIndex !== null && activeIndex < timeline.length - 1;

  const selectFile = useCallback(
    (file: File | null) => {
      setErrorMessage(null);
      setStatusMessage(null);
      if (!file) {
        setSelectedFile(null);
        return;
      }
      if (
        !isSupportedVideoFile(file) ||
        file.size <= 0 ||
        file.size > MAX_VIDEO_SIZE_BYTES
      ) {
        setSelectedFile(null);
        setErrorMessage(t('video.errorInvalidFile', language));
        return;
      }
      setSelectedFile(file);
      setPhase('idle');
      setProgressPct(0);
      setIsSampleMode(false);
    },
    [language]
  );

  const loadSampleTimeline = useCallback(() => {
    const events = SAMPLE_MATCH_TIMELINE;
    setErrorMessage(null);
    setTimeline(events);
    setPhase('completed');
    setProgressPct(100);
    setIsSampleMode(true);
    setStatusMessage(copy.sampleLoaded);
    if (events.length > 0) {
      setActiveIndex(0);
      onLoadTimelineEventRef.current(events[0]);
    } else {
      setActiveIndex(null);
    }
    onAutoCollapseRef.current?.();
  }, [copy.sampleLoaded]);

  const waitPollInterval = useCallback(
    () =>
      new Promise<void>((resolve) => {
        pollResolveRef.current = resolve;
        pollTimerRef.current = setTimeout(() => {
          pollTimerRef.current = null;
          pollResolveRef.current = null;
          resolve();
        }, pollIntervalMs);
      }),
    [pollIntervalMs]
  );

  const uploadAndAnalyze = useCallback(async () => {
    if (!selectedFile || isBusy) {
      return;
    }
    if (isOffline) {
      setPhase('failed');
      setErrorMessage(t('video.errorOffline', language));
      return;
    }

    cancelledRef.current = false;
    setErrorMessage(null);
    setTimeline([]);
    setActiveIndex(null);
    setIsSampleMode(false);
    setPhase('uploading');
    setProgressPct(5);
    setStatusMessage(t('video.analyzing', language));

    const storedHomography = loadStoredHomography();
    const courtCalibrationPoints =
      storedHomography?.corners.length === 4
        ? storedHomography.corners.map(
            (pt) => [pt.x, pt.y] as [number, number]
          )
        : undefined;

    abortUploadRequest();
    const uploadController = new AbortController();
    uploadAbortRef.current = uploadController;

    const session = await requestVideoUploadSession(
      {
        filename: selectedFile.name,
        content_type: getContentType(selectedFile),
        file_size_bytes: selectedFile.size,
        chunk_size_bytes: DEFAULT_CHUNK_SIZE_BYTES,
        camera_angle: cameraAngle,
        ...(courtCalibrationPoints
          ? { court_calibration_points: courtCalibrationPoints }
          : {}),
      },
      undefined,
      {
        signal: uploadController.signal,
        onWakingUp: () => {
          if (!cancelledRef.current) {
            setStatusMessage(t('video.wakingUp', language));
          }
        },
      }
    );
    if (uploadAbortRef.current === uploadController) {
      uploadAbortRef.current = null;
    }

    if (cancelledRef.current) return;
    if (!session) {
      setPhase('failed');
      setErrorMessage(
        mapFailureToMessage(getLastVideoFailureReason(), language)
      );
      return;
    }

    const totalChunks = Math.max(
      1,
      Math.ceil(selectedFile.size / DEFAULT_CHUNK_SIZE_BYTES)
    );
    for (let idx = 0; idx < totalChunks; idx += 1) {
      if (cancelledRef.current) return;
      const start = idx * DEFAULT_CHUNK_SIZE_BYTES;
      const end = Math.min(selectedFile.size, start + DEFAULT_CHUNK_SIZE_BYTES);
      const chunkBlob = selectedFile.slice(start, end);

      setStatusMessage(copy.uploadingStep(idx + 1, totalChunks));
      const chunkRes = await uploadVideoChunk(
        session.session_id,
        idx,
        chunkBlob
      );
      if (cancelledRef.current) return;
      if (!chunkRes) {
        setPhase('failed');
        setErrorMessage(
          mapFailureToMessage(getLastVideoFailureReason(), language)
        );
        return;
      }
      const uploadPct = Math.round(10 + ((idx + 1) / totalChunks) * 55);
      setProgressPct(uploadPct);
    }

    setPhase('finalizing');
    setProgressPct(70);
    setStatusMessage(copy.finalizingStep);
    const finalized = await finalizeVideoUpload(session.session_id);
    if (cancelledRef.current) return;
    if (!finalized) {
      setPhase('failed');
      setErrorMessage(
        mapFailureToMessage(getLastVideoFailureReason(), language)
      );
      return;
    }

    setPhase('polling');
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
      if (cancelledRef.current) return;
      const statusRes = await pollVideoSession(session.session_id);
      if (cancelledRef.current) return;
      if (!statusRes) {
        setPhase('failed');
        setErrorMessage(
          mapFailureToMessage(getLastVideoFailureReason(), language)
        );
        return;
      }
      const mappedPct = Math.max(
        70,
        Math.min(100, 70 + Math.round((statusRes.progress_pct / 100) * 30))
      );
      setProgressPct(mappedPct);

      if (statusRes.status === 'completed') {
        const events = statusRes.events ?? [];
        setTimeline(events);
        setPhase('completed');
        setProgressPct(100);
        setStatusMessage(
          t('video.shotCount', language, { count: events.length })
        );
        if (events.length > 0) {
          setActiveIndex(0);
          onLoadTimelineEventRef.current(events[0]);
          onAutoCollapseRef.current?.();
        } else {
          setActiveIndex(null);
        }
        return;
      }
      if (statusRes.status === 'failed') {
        setPhase('failed');
        setErrorMessage(t('video.errorProcessingFailed', language));
        return;
      }

      setStatusMessage(
        `${t('video.analyzing', language)} (${statusRes.progress_pct}%)`
      );
      await waitPollInterval();
    }

    if (!cancelledRef.current) {
      setPhase('failed');
      setErrorMessage(t('video.errorProcessingFailed', language));
    }
  }, [
    abortUploadRequest,
    cameraAngle,
    copy,
    isBusy,
    isOffline,
    language,
    selectedFile,
    waitPollInterval,
  ]);

  const selectShot = useCallback(
    (index: number) => {
      if (timeline.length === 0) {
        return;
      }
      const clamped = Math.max(0, Math.min(timeline.length - 1, index));
      setActiveIndex(clamped);
      onLoadTimelineEventRef.current(timeline[clamped]);
      onAutoCollapseRef.current?.();
    },
    [timeline]
  );

  const stepPrev = useCallback(() => {
    if (timeline.length === 0 || activeIndex === null) {
      return;
    }
    const next = Math.max(0, activeIndex - 1);
    if (next === activeIndex) {
      return;
    }
    setActiveIndex(next);
    onLoadTimelineEventRef.current(timeline[next]);
  }, [activeIndex, timeline]);

  const stepNext = useCallback(() => {
    if (timeline.length === 0 || activeIndex === null) {
      return;
    }
    const next = Math.min(timeline.length - 1, activeIndex + 1);
    if (next === activeIndex) {
      return;
    }
    setActiveIndex(next);
    onLoadTimelineEventRef.current(timeline[next]);
  }, [activeIndex, timeline]);

  const cancelAndReset = useCallback(() => {
    cancelledRef.current = true;
    abortUploadRequest();
    clearPendingPollTimer();
    setPhase('idle');
    setProgressPct(0);
    setStatusMessage(null);
    setErrorMessage(null);
  }, [abortUploadRequest, clearPendingPollTimer]);

  return {
    selectedFile,
    phase,
    progressPct,
    statusMessage,
    errorMessage,
    timeline,
    activeIndex,
    activeEvent,
    isBusy,
    canStepPrev,
    canStepNext,
    isOffline,
    isSampleMode,
    cameraAngle,
    setCameraAngle,
    selectFile,
    loadSampleTimeline,
    uploadAndAnalyze,
    selectShot,
    stepPrev,
    stepNext,
    cancelAndReset,
  };
}
