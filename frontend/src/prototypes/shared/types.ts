export type ConceptId = 'topo' | 'crux' | 'granite' | 'chronicle';

export type ScreenId =
  | 'dashboard'
  | 'active-workout'
  | 'exercise-select'
  | 'history'
  | 'workout-details'
  | 'climbing'
  | 'analytics'
  | 'recovery';

export type ThemeMode = 'light' | 'dark';

export type ViewportPreset = 'responsive' | 'mobile-390' | 'mobile-430' | 'tablet-768' | 'desktop-1440';

export type WorkoutType = 'strength' | 'climbing' | 'cardio' | 'hiking' | 'recovery' | 'other';
export type WorkoutStatus = 'draft' | 'in_progress' | 'completed';

export type MeasurementMetric =
  | 'repetitions'
  | 'weight_kg'
  | 'duration_seconds'
  | 'platform_height_cm'
  | 'distance_meters'
  | 'side';

export type SideValue = 'left' | 'right' | 'both' | 'not_applicable';

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroups: string[];
  equipment: string;
  description: string;
  metrics: MeasurementMetric[];
  unilateralMode?: 'grouped' | 'split_sides' | 'none';
  isCustom?: boolean;
}

export interface ExerciseSet {
  id: string;
  setNumber: number;
  repetitions?: number | null;
  weightKg?: number | null;
  durationSeconds?: number | null;
  platformHeightCm?: number | null;
  distanceMeters?: number | null;
  side?: SideValue;
  rpe?: number | null;
  isWarmup: boolean;
  isCompleted: boolean;
  notes?: string;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  position: number;
  notes?: string;
  previousSummary?: string;
  sets: ExerciseSet[];
}

export interface CardioSegment {
  id: string;
  activityType: 'treadmill' | 'running' | 'cycling' | 'hiking' | 'swimming' | 'kayaking' | 'other';
  activityLabel: string;
  durationSeconds?: number | null;
  distanceMeters?: number | null;
  averageSpeedKmh?: number | null;
  inclineValue?: number | null;
  inclineUnit?: 'percent' | 'degrees' | 'unknown';
  elevationGainMeters?: number | null;
  averageHeartRate?: number | null;
  backpackWeightKg?: number | null;
  notes?: string;
}

export type GradingSystem = 'french' | 'font' | 'v_scale' | 'yds';
export type ClimbingType = 'bouldering' | 'auto_belay' | 'top_rope' | 'lead';
export type AttemptResult = 'completed' | 'incomplete';
export type AscentStyle = 'onsight' | 'flash' | 'redpoint' | 'other';

export interface ClimbingAttempt {
  id: string;
  routeName?: string;
  routeColor?: string;
  gradingSystem: GradingSystem;
  grade: string;
  climbingType: ClimbingType;
  attemptNumber: number;
  result: AttemptResult;
  style?: AscentStyle;
  durationSeconds?: number | null;
  notes?: string;
}

export interface ClimbingSessionMeta {
  coachFeedback?: string;
  fearOfHeight?: number | null;
  fingerFatigue?: number | null;
  forearmFatigue?: number | null;
}

export interface Workout {
  id: string;
  type: WorkoutType;
  status: WorkoutStatus;
  title: string;
  workoutDate: string; // YYYY-MM-DD
  durationSeconds?: number | null;
  location?: string;
  perceivedExertion?: number | null;
  notes?: string;
  cardioSegments: CardioSegment[];
  exercises: WorkoutExercise[];
  climbingAttempts?: ClimbingAttempt[];
  climbingMeta?: ClimbingSessionMeta;
  isSynthetic?: boolean;
  fixtureLabel?: string;
}

export type FingerCondition = 'normal' | 'fatigued' | 'pain';

export interface RecoveryLog {
  date: string;
  sleepDurationMinutes?: number | null;
  sleepQuality?: number | null; // 1-5
  fatigueLevel?: number | null; // 1-5
  muscleSoreness?: number | null; // 1-5
  fingerCondition?: FingerCondition;
  mood?: number | null; // 1-5
  notes?: string;
  isSynthetic?: boolean;
}

export interface BodyMetric {
  id: string;
  measuredAt: string;
  weightKg?: number | null;
  waistCm?: number | null;
  notes?: string;
  isSynthetic?: boolean;
}
