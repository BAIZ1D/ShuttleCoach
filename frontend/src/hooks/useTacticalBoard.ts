import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkLatestModel,
  clearTelemetryQueue,
  flushTelemetryBeacon,
  queueTelemetryEvent,
} from '../api/tier2Client';
import { voiceCoach, type VoiceStatus } from '../audio/voiceCoach';
import type { AudioCueState } from '../components/AudioCueBanner';
import { T_POINTS } from '../config/policyConfig';
import {
  loadWeaknessProfile,
  recordWeakness,
  resetWeaknessProfile,
  type WeaknessProfile,
} from '../drills/weaknessProfiler';
import {
  onnxPredictor,
  type EngineStatus,
  type StatusListener,
} from '../engine/onnxPredictor';
import type {
  CourtTheme,
  ITacticalPredictor,
  Language,
  Persona,
  TacticalQuery,
  TacticalRecommendation,
} from '../types/tactical';
import { clampToHalfCourt, discretizeZone } from '../utils/courtGeometry';

export type ActiveRank = 1 | 2 | 3;

export interface AtomicBoardUpdate {
  playerX: number;
  playerY: number;
  shuttleX?: number;
  shuttleY?: number;
  opponentX?: number;
  opponentY?: number;
  incomingStrokeCode?: number;
  ballRound?: number;
}

interface PredictorWithStatus extends ITacticalPredictor {
  getStatus?: () => EngineStatus;
  getLastLatencyMs?: () => number | null;
  subscribeStatus?: (listener: StatusListener) => () => void;
}

const DEFAULT_INCOMING_STROKE = 2; // Clear
const DEFAULT_BALL_ROUND = 3; // Open rally
const TELEMETRY_OPT_IN_KEY = 'shuttlecoach_telemetry_opt_in';
const WEAKNESS_DEBOUNCE_MS = 600;

function readInitialTelemetryOptIn(): boolean {
  try {
    return window.localStorage.getItem(TELEMETRY_OPT_IN_KEY) === 'true';
  } catch {
    return false;
  }
}

function createInitialQuery(): TacticalQuery {
  return {
    player_x_m: T_POINTS.PLAYER_T_X_M,
    player_y_m: T_POINTS.PLAYER_T_Y_M,
    opponent_x_m: T_POINTS.OPPONENT_T_X_M,
    opponent_y_m: T_POINTS.OPPONENT_T_Y_M,
    incoming_core_type_code: DEFAULT_INCOMING_STROKE,
    incoming_landing_x_m: T_POINTS.PLAYER_T_X_M,
    incoming_landing_y_m: T_POINTS.PLAYER_T_Y_M,
    incoming_landing_zone: discretizeZone(
      T_POINTS.PLAYER_T_X_M,
      T_POINTS.PLAYER_T_Y_M
    ),
    acting_score: 0,
    opponent_score: 0,
    ball_round: DEFAULT_BALL_ROUND,
    persona: 'Neutral',
  };
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(Math.round(value), 0), 30);
}

function clampRound(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BALL_ROUND;
  return Math.max(1, Math.round(value));
}

export function useTacticalBoard(
  predictor: PredictorWithStatus = onnxPredictor
) {
  const [query, setQuery] = useState<TacticalQuery>(createInitialQuery);
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<CourtTheme>('green');
  const [independentShuttle, setIndependentShuttleState] = useState(false);
  const [activeRank, setActiveRank] = useState<ActiveRank>(1);
  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [recommendation, setRecommendation] =
    useState<TacticalRecommendation | null>(null);
  const [engineStatus, setEngineStatus] = useState<EngineStatus>(() =>
    predictor.getStatus ? predictor.getStatus() : 'fallback'
  );
  const [latencyMs, setLatencyMs] = useState<number | null>(() =>
    predictor.getLastLatencyMs ? predictor.getLastLatencyMs() : null
  );
  const [statusRevision, setStatusRevision] = useState(0);
  const [telemetryOptIn, setTelemetryOptInState] = useState<boolean>(
    readInitialTelemetryOptIn
  );
  const [remoteModelVersion, setRemoteModelVersion] = useState<string | null>(
    null
  );
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>(() =>
    voiceCoach.getStatus('en')
  );
  const [activeAudioCue, setActiveAudioCue] = useState<AudioCueState | null>(
    null
  );
  const [weaknessProfile, setWeaknessProfile] =
    useState<WeaknessProfile>(loadWeaknessProfile);
  const weaknessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingWeakness = useCallback(() => {
    if (weaknessTimerRef.current !== null) {
      clearTimeout(weaknessTimerRef.current);
      weaknessTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingWeakness, [clearPendingWeakness]);

  const setTelemetryOptIn = useCallback((enabled: boolean) => {
    setTelemetryOptInState(enabled);
    try {
      window.localStorage.setItem(TELEMETRY_OPT_IN_KEY, String(enabled));
    } catch {
      // Ignore storage quota / private mode errors
    }
    if (!enabled) {
      clearTelemetryQueue();
    }
  }, []);

  useEffect(() => {
    let active = true;
    checkLatestModel().then((meta) => {
      if (active && meta?.model_version) {
        setRemoteModelVersion(meta.model_version);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handlePageHide = () => {
      if (telemetryOptIn) {
        flushTelemetryBeacon();
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [telemetryOptIn]);

  useEffect(() => {
    if (!predictor.subscribeStatus) {
      return undefined;
    }
    const unsubscribe = predictor.subscribeStatus((nextStatus) => {
      setEngineStatus(nextStatus);
      if (nextStatus === 'ready') {
        setStatusRevision((rev) => rev + 1);
      }
    });
    return unsubscribe;
  }, [predictor]);

  useEffect(() => {
    let cancelled = false;
    predictor
      .predict(query)
      .then((rec) => {
        if (!cancelled) {
          setRecommendation(rec);
          const nextLatency = predictor.getLastLatencyMs
            ? predictor.getLastLatencyMs()
            : null;
          if (predictor.getLastLatencyMs) {
            setLatencyMs(nextLatency);
          }
          clearPendingWeakness();
          if (
            rec?.primary &&
            (rec.primary.win_prob < 0.45 || rec.primary.is_defensive_recovery)
          ) {
            const strokeCode = query.incoming_core_type_code;
            const landingZone = query.incoming_landing_zone;
            const reason = rec.primary.is_defensive_recovery
              ? 'defensive_recovery'
              : 'low_win_prob';
            weaknessTimerRef.current = setTimeout(() => {
              weaknessTimerRef.current = null;
              setWeaknessProfile(recordWeakness(strokeCode, landingZone, reason));
            }, WEAKNESS_DEBOUNCE_MS);
          }
          if (telemetryOptIn && rec?.primary) {
            queueTelemetryEvent(
              {
                persona: query.persona,
                incoming_stroke_code: query.incoming_core_type_code,
                recommended_stroke_code: rec.primary.stroke_code,
                ball_round: query.ball_round,
                inference_ms: nextLatency,
                offline_mode:
                  typeof navigator !== 'undefined'
                    ? navigator.onLine === false
                    : false,
              },
              true
            );
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearPendingWeakness();
          setRecommendation(null);
        }
      });
    return () => {
      cancelled = true;
      clearPendingWeakness();
    };
  }, [predictor, query, statusRevision, telemetryOptIn, clearPendingWeakness]);

  const setPlayerPosition = useCallback(
    (xM: number, yM: number) => {
      const clamped = clampToHalfCourt(xM, yM, 'near');
      setQuery((prev) => ({
        ...prev,
        player_x_m: clamped.xM,
        player_y_m: clamped.yM,
        ...(independentShuttle
          ? {}
          : {
              incoming_landing_x_m: clamped.xM,
              incoming_landing_y_m: clamped.yM,
              incoming_landing_zone: discretizeZone(clamped.xM, clamped.yM),
            }),
      }));
    },
    [independentShuttle]
  );

  const setOpponentPosition = useCallback((xM: number, yM: number) => {
    const clamped = clampToHalfCourt(xM, yM, 'far');
    setQuery((prev) => ({
      ...prev,
      opponent_x_m: clamped.xM,
      opponent_y_m: clamped.yM,
    }));
  }, []);

  const setShuttlePosition = useCallback((xM: number, yM: number) => {
    const clamped = clampToHalfCourt(xM, yM, 'near');
    setQuery((prev) => ({
      ...prev,
      incoming_landing_x_m: clamped.xM,
      incoming_landing_y_m: clamped.yM,
      incoming_landing_zone: discretizeZone(clamped.xM, clamped.yM),
    }));
  }, []);

  const applyRadarUpdate = useCallback(
    (update: AtomicBoardUpdate) => {
      const clampedPlayer = clampToHalfCourt(
        update.playerX,
        update.playerY,
        'near'
      );
      const hasExplicitShuttle =
        typeof update.shuttleX === 'number' &&
        Number.isFinite(update.shuttleX) &&
        typeof update.shuttleY === 'number' &&
        Number.isFinite(update.shuttleY);
      const clampedShuttle = hasExplicitShuttle
        ? clampToHalfCourt(update.shuttleX!, update.shuttleY!, 'near')
        : null;
      const hasOpponent =
        typeof update.opponentX === 'number' &&
        Number.isFinite(update.opponentX) &&
        typeof update.opponentY === 'number' &&
        Number.isFinite(update.opponentY);
      const clampedOpponent = hasOpponent
        ? clampToHalfCourt(update.opponentX!, update.opponentY!, 'far')
        : null;

      setQuery((prev) => {
        const nextShuttleX = clampedShuttle
          ? clampedShuttle.xM
          : independentShuttle
            ? (prev.incoming_landing_x_m ?? clampedPlayer.xM)
            : clampedPlayer.xM;
        const nextShuttleY = clampedShuttle
          ? clampedShuttle.yM
          : independentShuttle
            ? (prev.incoming_landing_y_m ?? clampedPlayer.yM)
            : clampedPlayer.yM;

        const nextStrokeCode =
          typeof update.incomingStrokeCode === 'number' &&
          Number.isFinite(update.incomingStrokeCode)
            ? Math.min(Math.max(Math.round(update.incomingStrokeCode), 0), 10)
            : prev.incoming_core_type_code;

        const nextBallRound =
          typeof update.ballRound === 'number' &&
          Number.isFinite(update.ballRound)
            ? clampRound(update.ballRound)
            : prev.ball_round;

        return {
          ...prev,
          player_x_m: clampedPlayer.xM,
          player_y_m: clampedPlayer.yM,
          incoming_landing_x_m: nextShuttleX,
          incoming_landing_y_m: nextShuttleY,
          incoming_landing_zone: discretizeZone(nextShuttleX, nextShuttleY),
          opponent_x_m: clampedOpponent ? clampedOpponent.xM : prev.opponent_x_m,
          opponent_y_m: clampedOpponent ? clampedOpponent.yM : prev.opponent_y_m,
          incoming_core_type_code: nextStrokeCode,
          ball_round: nextBallRound,
        };
      });
    },
    [independentShuttle]
  );

  const setIndependentShuttle = useCallback((enabled: boolean) => {
    setIndependentShuttleState(enabled);
    if (!enabled) {
      setQuery((prev) => ({
        ...prev,
        incoming_landing_x_m: prev.player_x_m,
        incoming_landing_y_m: prev.player_y_m,
        incoming_landing_zone: discretizeZone(prev.player_x_m, prev.player_y_m),
      }));
    }
  }, []);

  const selectStroke = useCallback((code: number) => {
    if (!Number.isFinite(code)) return;
    const safeCode = Math.min(Math.max(Math.round(code), 0), 10);
    setQuery((prev) => ({
      ...prev,
      incoming_core_type_code: safeCode,
      ball_round:
        safeCode === 10
          ? 1
          : prev.ball_round === 1
            ? DEFAULT_BALL_ROUND
            : prev.ball_round,
    }));
  }, []);

  const setActingScore = useCallback((score: number) => {
    const safe = clampScore(score);
    setQuery((prev) => ({ ...prev, acting_score: safe }));
  }, []);

  const setOpponentScore = useCallback((score: number) => {
    const safe = clampScore(score);
    setQuery((prev) => ({ ...prev, opponent_score: safe }));
  }, []);

  const setBallRound = useCallback((round: number) => {
    const safe = clampRound(round);
    setQuery((prev) => ({
      ...prev,
      ball_round: safe,
      incoming_core_type_code:
        safe === 1
          ? 10
          : prev.incoming_core_type_code === 10
            ? DEFAULT_INCOMING_STROKE
            : prev.incoming_core_type_code,
    }));
  }, []);

  const setPersona = useCallback((persona: Persona) => {
    setQuery((prev) => ({ ...prev, persona }));
  }, []);

  const resetRally = useCallback(() => {
    setQuery((prev) => ({
      ...prev,
      player_x_m: T_POINTS.PLAYER_T_X_M,
      player_y_m: T_POINTS.PLAYER_T_Y_M,
      opponent_x_m: T_POINTS.OPPONENT_T_X_M,
      opponent_y_m: T_POINTS.OPPONENT_T_Y_M,
      incoming_core_type_code: DEFAULT_INCOMING_STROKE,
      incoming_landing_x_m: T_POINTS.PLAYER_T_X_M,
      incoming_landing_y_m: T_POINTS.PLAYER_T_Y_M,
      incoming_landing_zone: discretizeZone(
        T_POINTS.PLAYER_T_X_M,
        T_POINTS.PLAYER_T_Y_M
      ),
      ball_round: DEFAULT_BALL_ROUND,
    }));
    setActiveRank(1);
  }, []);

  const resetProfile = useCallback(() => {
    clearPendingWeakness();
    setWeaknessProfile(resetWeaknessProfile());
  }, [clearPendingWeakness]);

  const resetSettings = useCallback(() => {
    setLanguage('en');
    setTheme('green');
    setIndependentShuttleState(false);
    setVoiceEnabled(false);
    setQuery((prev) => ({
      ...prev,
      persona: 'Neutral',
      incoming_landing_x_m: prev.player_x_m,
      incoming_landing_y_m: prev.player_y_m,
      incoming_landing_zone: discretizeZone(prev.player_x_m, prev.player_y_m),
    }));
  }, []);

  useEffect(() => {
    setVoiceStatus(voiceCoach.getStatus(language));
    return voiceCoach.subscribeStatus(language, (nextStatus) => {
      setVoiceStatus(nextStatus);
    });
  }, [language]);

  useEffect(() => {
    if (!activeAudioCue) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setActiveAudioCue(null);
    }, 2200);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeAudioCue]);

  useEffect(() => {
    if (!voiceEnabled || !recommendation?.primary) {
      return;
    }
    const result = voiceCoach.speakRecommendation(
      recommendation.primary,
      language
    );
    setVoiceStatus(result.status);
    if (result.usedFallback) {
      setActiveAudioCue({
        id: Date.now(),
        text: result.text,
        usedFallback: true,
      });
    }
  }, [recommendation, voiceEnabled, language]);

  const toggleVoice = useCallback(
    (nextEnabled?: boolean) => {
      const target =
        typeof nextEnabled === 'boolean' ? nextEnabled : !voiceEnabled;
      setVoiceEnabled(target);
      if (target) {
        const result = voiceCoach.unlockVoice(language);
        setVoiceStatus(result.status);
        if (result.usedFallback) {
          setActiveAudioCue({
            id: Date.now(),
            text: result.text,
            usedFallback: true,
          });
        }
      }
    },
    [voiceEnabled, language]
  );

  const testVoice = useCallback(() => {
    const result = voiceCoach.testVoice(language);
    setVoiceStatus(result.status);
    if (result.usedFallback) {
      setActiveAudioCue({
        id: Date.now(),
        text: result.text,
        usedFallback: true,
      });
    }
  }, [language]);

  return {
    query,
    language,
    theme,
    independentShuttle,
    activeRank,
    isWheelOpen,
    isSettingsOpen,
    isDrawerExpanded,
    recommendation,
    engineStatus,
    latencyMs,
    telemetryOptIn,
    remoteModelVersion,
    voiceEnabled,
    voiceStatus,
    activeAudioCue,
    weaknessProfile,
    setPlayerPosition,
    setOpponentPosition,
    setShuttlePosition,
    applyRadarUpdate,
    setIndependentShuttle,
    selectStroke,
    setActingScore,
    setOpponentScore,
    setBallRound,
    setPersona,
    setLanguage,
    setTheme,
    setActiveRank,
    setIsWheelOpen,
    setIsSettingsOpen,
    setIsDrawerExpanded,
    setTelemetryOptIn,
    toggleVoice,
    testVoice,
    resetRally,
    resetSettings,
    resetWeaknessProfile: resetProfile,
  };
}
