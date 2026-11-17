import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Film,
  Loader2,
  Play,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import {
  MAX_VIDEO_SIZE_BYTES,
  SAMPLE_MATCH_TIMELINE,
  canAttemptNetwork,
  finalizeVideoUpload,
  pollVideoSession,
  requestVideoUploadSession,
  uploadVideoChunk,
  type VideoTimelineEvent,
} from '../api/tier2Client';
import { STROKE_OPTIONS } from '../config/policyConfig';

export interface VideoAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadTimelineEvent: (event: VideoTimelineEvent) => void;
  pollIntervalMs?: number;
}

type ModalPhase =
  | 'idle'
  | 'uploading'
  | 'finalizing'
  | 'polling'
  | 'completed'
  | 'failed';

const DEFAULT_CHUNK_SIZE_BYTES = 1_048_576; // 1 MB
const MAX_POLL_ATTEMPTS = 60;

function getStrokeLabel(code: number): string {
  return (
    STROKE_OPTIONS.find((opt) => opt.code === code)?.label ?? `stroke #${code}`
  );
}

function isSupportedVideoFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return lowerName.endsWith('.mp4') || lowerName.endsWith('.mov');
}

function getContentType(file: File): 'video/mp4' | 'video/quicktime' {
  return file.name.toLowerCase().endsWith('.mov')
    ? 'video/quicktime'
    : 'video/mp4';
}

export function VideoAnalysisModal({
  isOpen,
  onClose,
  onLoadTimelineEvent,
  pollIntervalMs = 500,
}: VideoAnalysisModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<ModalPhase>('idle');
  const [progressPct, setProgressPct] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<VideoTimelineEvent[]>([]);

  const cancelledRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    cancelledRef.current = !isOpen;
    if (!isOpen && pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    return () => {
      cancelledRef.current = true;
      if (pollTimerRef.current !== null) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const networkAvailable = canAttemptNetwork();
  const isBusy =
    phase === 'uploading' || phase === 'finalizing' || phase === 'polling';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!isSupportedVideoFile(file)) {
      setSelectedFile(null);
      setErrorMessage('Unsupported format. Please select an .mp4 or .mov clip.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_VIDEO_SIZE_BYTES) {
      setSelectedFile(null);
      setErrorMessage(
        'Clip exceeds the 50 MB limit (or is empty). Choose a smaller MP4/MOV clip.'
      );
      return;
    }
    setSelectedFile(file);
    setPhase('idle');
    setProgressPct(0);
  };

  const handleLoadSampleTimeline = () => {
    setErrorMessage(null);
    setTimeline(SAMPLE_MATCH_TIMELINE);
    setPhase('completed');
    setProgressPct(100);
    setStatusMessage(
      'Loaded built-in SEA singles sample rally timeline (offline).'
    );
  };

  const waitPollInterval = () =>
    new Promise<void>((resolve) => {
      pollTimerRef.current = setTimeout(() => {
        pollTimerRef.current = null;
        resolve();
      }, pollIntervalMs);
    });

  const handleUploadAndAnalyze = async () => {
    if (!selectedFile || isBusy) {
      return;
    }
    if (!canAttemptNetwork()) {
      setErrorMessage(
        'Tier-2 backend is offline or unconfigured. Use "Load Sample Match Timeline" below.'
      );
      return;
    }

    cancelledRef.current = false;
    setErrorMessage(null);
    setTimeline([]);
    setPhase('uploading');
    setProgressPct(5);
    setStatusMessage('Staging upload session…');

    const session = await requestVideoUploadSession({
      filename: selectedFile.name,
      content_type: getContentType(selectedFile),
      file_size_bytes: selectedFile.size,
      chunk_size_bytes: DEFAULT_CHUNK_SIZE_BYTES,
    });

    if (cancelledRef.current) return;
    if (!session) {
      setPhase('failed');
      setErrorMessage(
        'Could not start upload session with Tier-2 backend. Try again or load the sample timeline.'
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

      setStatusMessage(`Uploading chunk ${idx + 1} of ${totalChunks}…`);
      const chunkRes = await uploadVideoChunk(
        session.session_id,
        idx,
        chunkBlob
      );
      if (cancelledRef.current) return;
      if (!chunkRes) {
        setPhase('failed');
        setErrorMessage(`Chunk ${idx + 1} upload failed.`);
        return;
      }
      const uploadPct = Math.round(((idx + 1) / totalChunks) * 70);
      setProgressPct(uploadPct);
    }

    setPhase('finalizing');
    setProgressPct(75);
    setStatusMessage('Finalizing clip and queuing rally extraction…');
    const finalized = await finalizeVideoUpload(session.session_id);
    if (cancelledRef.current) return;
    if (!finalized) {
      setPhase('failed');
      setErrorMessage('Failed to finalize video upload.');
      return;
    }

    setPhase('polling');
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
      if (cancelledRef.current) return;
      const statusRes = await pollVideoSession(session.session_id);
      if (cancelledRef.current) return;
      if (!statusRes) {
        setPhase('failed');
        setErrorMessage('Lost connection while polling analysis job.');
        return;
      }
      const mappedPct = Math.max(
        75,
        Math.min(100, 75 + Math.round((statusRes.progress_pct / 100) * 25))
      );
      setProgressPct(mappedPct);

      if (statusRes.status === 'completed') {
        setTimeline(statusRes.events);
        setPhase('completed');
        setProgressPct(100);
        setStatusMessage(
          `Extracted ${statusRes.events.length} rally shot${statusRes.events.length === 1 ? '' : 's'}.`
        );
        return;
      }
      if (statusRes.status === 'failed') {
        setPhase('failed');
        setErrorMessage(statusRes.error ?? 'Server-side video analysis failed.');
        return;
      }

      setStatusMessage(
        `Analyzing rally frames (${statusRes.progress_pct}%)…`
      );
      await waitPollInterval();
    }

    if (!cancelledRef.current) {
      setPhase('failed');
      setErrorMessage('Video analysis timed out. Please try a shorter clip.');
    }
  };

  const handleClose = () => {
    cancelledRef.current = true;
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video Clip Analysis"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Film className="h-5 w-5 text-[#FACC15]" aria-hidden="true" />
              <span>Video Clip Analysis (v2)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Upload an MP4/MOV singles clip (&lt;= 50 MB) or explore a sample
              rally timeline offline.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close Video Analysis"
            onClick={handleClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Non-blocking Offline Notice */}
        {!networkAvailable && (
          <div
            data-testid="video-offline-notice"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200"
          >
            <WifiOff
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <span>
              Tier-2 server offline or unconfigured — clip upload is paused, but
              you can load the built-in sample match timeline below.
            </span>
          </div>
        )}

        {/* File Picker */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2.5">
          <label
            htmlFor="video-clip-input"
            className="block text-xs font-semibold text-slate-300"
          >
            Select Rally Clip (MP4 / MOV, max 50 MB)
          </label>
          <input
            id="video-clip-input"
            aria-label="Select Rally Clip"
            type="file"
            accept="video/mp4,video/quicktime,.mp4,.mov"
            disabled={isBusy}
            onChange={handleFileChange}
            className="block w-full text-xs text-slate-300 file:mr-3 file:min-h-[40px] file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:text-xs file:font-semibold file:text-slate-100 hover:file:bg-slate-700"
          />
          {selectedFile && (
            <div className="text-[11px] text-slate-400">
              Selected: <span className="text-slate-200">{selectedFile.name}</span>{' '}
              ({(selectedFile.size / 1_048_576).toFixed(2)} MB)
            </div>
          )}
        </div>

        {/* Validation / Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {/* Progress Bar */}
        {(isBusy || phase === 'completed') && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                {isBusy ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-[#FACC15]"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                <span>{statusMessage ?? 'Working…'}</span>
              </span>
              <span className="tabular-nums font-semibold">{progressPct}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
            >
              <div
                className="h-full bg-[#FACC15] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!selectedFile || isBusy || !networkAvailable}
            onClick={() => void handleUploadAndAnalyze()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Upload &amp; Analyze</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleLoadSampleTimeline}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#FACC15]/50 bg-[#FACC15]/10 px-4 text-xs font-semibold text-[#FACC15] transition hover:bg-[#FACC15]/20 disabled:opacity-50"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Load Sample Match Timeline</span>
          </button>
        </div>

        {/* Extracted Rally Timeline */}
        {timeline.length > 0 && (
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Extracted Rally Timeline ({timeline.length})
            </h3>
            <ul className="space-y-2">
              {timeline.map((ev) => (
                <li
                  key={ev.event_id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold capitalize text-white">
                      {getStrokeLabel(ev.incoming_core_type_code)}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {ev.timestamp_s.toFixed(1)}s · Round {ev.ball_round} ·{' '}
                      {Math.round(ev.confidence * 100)}% conf
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLoadTimelineEvent(ev);
                      handleClose();
                    }}
                    className="min-h-[48px] shrink-0 rounded-xl bg-[#FACC15] px-3.5 text-xs font-semibold text-slate-950 transition hover:bg-yellow-300"
                  >
                    Load onto Court
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
