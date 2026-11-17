import { useCallback, useEffect, useState } from 'react';
import { T_POINTS } from '../config/policyConfig';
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

interface PredictorWithStatus extends ITacticalPredictor {
  getStatus?: () => EngineStatus;
  getLastLatencyMs?: () => number | null;
  subscribeStatus?: (listener: StatusListener) => () => void;
}

const DEFAULT_INCOMING_STROKE = 2; // Clear
const DEFAULT_BALL_ROUND = 3; // Open rally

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
          if (predictor.getLastLatencyMs) {
            setLatencyMs(predictor.getLastLatencyMs());
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRecommendation(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [predictor, query, statusRevision]);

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

  const resetSettings = useCallback(() => {
    setLanguage('en');
    setTheme('green');
    setIndependentShuttleState(false);
    setQuery((prev) => ({
      ...prev,
      persona: 'Neutral',
      incoming_landing_x_m: prev.player_x_m,
      incoming_landing_y_m: prev.player_y_m,
      incoming_landing_zone: discretizeZone(prev.player_x_m, prev.player_y_m),
    }));
  }, []);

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
    setPlayerPosition,
    setOpponentPosition,
    setShuttlePosition,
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
    resetRally,
    resetSettings,
  };
}
