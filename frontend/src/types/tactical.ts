/**
 * Shared TypeScript tactical contracts mirroring `src/models/schema.py`
 * and defining UI theme, language, and multi-touch pointer types.
 */

export type Persona = 'INA' | 'MAS' | 'THA' | 'Neutral';
export type Language = 'en' | 'id' | 'ms' | 'th';
export type CourtTheme = 'green' | 'dark';
export type PointerTarget = 'player' | 'opponent' | 'shuttle';

export interface TacticalQuery {
  player_x_m: number;
  player_y_m: number;
  opponent_x_m: number;
  opponent_y_m: number;

  incoming_core_type_code: number;
  incoming_landing_x_m?: number | null;
  incoming_landing_y_m?: number | null;
  incoming_landing_zone: number;

  acting_score: number;
  opponent_score: number;
  ball_round: number;
  persona: Persona;
}

export interface CandidateRecommendation {
  rank: number;
  stroke_code: number;
  stroke_name: string;
  classifier_prob: number;
  win_prob: number;

  landing_x_m: number;
  landing_y_m: number;
  landing_x_norm: number;
  landing_y_norm: number;
  landing_zone: number;

  has_margin_warning: boolean;
  is_defensive_recovery: boolean;
  tactical_cue: Record<Language, string>;
}

export interface DifferentialMeta {
  delta_pct: number;
  stroke_code: number;
  persona: Exclude<Persona, 'Neutral'>;
}

export interface TacticalRecommendation {
  primary: CandidateRecommendation;
  alternatives: CandidateRecommendation[];
  active_persona: string;
  differential_badge?: string | null;
  differential_meta?: DifferentialMeta | null;
}

export interface ITacticalPredictor {
  predict(query: TacticalQuery): Promise<TacticalRecommendation>;
}
