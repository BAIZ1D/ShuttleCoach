import policyConfigJson from '../../../models/onnx/policy_config.json';
import type { Language } from '../types/tactical';

export interface StrokeOption {
  code: number;
  label: string;
}

export interface CourtBoundsConfig {
  MIN_ENVELOPE_X: number;
  MAX_ENVELOPE_X: number;
  MIN_ENVELOPE_Y: number;
  MAX_ENVELOPE_Y: number;
  MIN_LEGAL_X: number;
  MAX_LEGAL_X: number;
  MIN_LEGAL_Y: number;
  MAX_LEGAL_Y: number;
  MARGIN_THRESHOLD: number;
}

export interface CourtDimensionsConfig {
  width_m: number;
  length_m: number;
  net_y_m: number;
}

export interface TPointsConfig {
  PLAYER_T_X_M: number;
  PLAYER_T_Y_M: number;
  OPPONENT_T_X_M: number;
  OPPONENT_T_Y_M: number;
}

export const CORE_CLASSES: Record<string, string> = policyConfigJson.core_classes;

export const STROKE_OPTIONS: StrokeOption[] = [
  ...Object.entries(policyConfigJson.core_classes)
    .map(([code, label]) => ({
      code: Number(code),
      label,
    }))
    .sort((a, b) => a.code - b.code),
  { code: 10, label: 'serve start' },
];

export const REGIONAL_BOOSTS: Record<string, Record<string, number>> =
  policyConfigJson.regional_boosts;

export const TACTICAL_COACHING_MATRIX: Record<
  string,
  Record<Language, string>
> = policyConfigJson.tactical_coaching_matrix;

export const COURT_DIMENSIONS: CourtDimensionsConfig = policyConfigJson.court;

export const COURT_BOUNDS: CourtBoundsConfig = policyConfigJson.bounds;

export const T_POINTS: TPointsConfig = policyConfigJson.t_points;
