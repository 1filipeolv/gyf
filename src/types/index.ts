export type Goal = 'hypertrophy' | 'fat_loss' | 'recomposition' | 'strength' | 'maintenance';
export type Sex = 'male' | 'female';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type WeightUnit = 'kg' | 'lb';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quadriceps'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'traps'
  | 'full_body';

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'bodyweight'
  | 'smith'
  | 'band'
  | 'other';

export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export type ActivityType = 'strength' | 'run' | 'swim' | 'walk' | 'bike' | 'other';

export type PhotoAngle = 'front' | 'side' | 'back';

export type MeasurementSite =
  | 'neck'
  | 'shoulders'
  | 'chest'
  | 'waist'
  | 'abdomen'
  | 'hips'
  | 'glutes'
  | 'bicepLeft'
  | 'bicepRight'
  | 'forearmLeft'
  | 'forearmRight'
  | 'thighLeft'
  | 'thighRight'
  | 'calfLeft'
  | 'calfRight';

export type Priority = 'high' | 'medium' | 'low';

export type Timestamped = {
  id: string;
  createdAt: number;
  updatedAt: number;
};

export type EffortLevel = 'near_limit' | 'at_limit';

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  sex?: Sex;
  birthDate?: string;
  heightCm?: number;
  goal: Goal;
  experience: ExperienceLevel;
  weightUnit: WeightUnit;
  weeklyFrequencyTarget?: number;
  targetWeightKg?: number;
  restTimerDefaultSec: number;
  avatarUri?: string;
  stepsGoal?: number;
  effortLevel?: EffortLevel;
  weeklyLossKg?: number;
  onboardingDone?: boolean;
  onboardingStep?: number;
  startDate?: string;
  photoPending?: boolean;
  runStartDate?: string;
  runHrMax?: number;
  runDays?: number[];
  createdAt: number;
  updatedAt: number;
};

export type Exercise = Timestamped & {
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  isCustom: boolean;
  notes?: string;
};

export type WorkoutSet = {
  id: string;
  order: number;
  type: SetType;
  reps: number;
  weightKg: number;
  rpe?: number;
  restSec?: number;
  completed: boolean;
  isPR?: boolean;
};

export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroup;
  order: number;
  sets: WorkoutSet[];
  notes?: string;
  equipment?: Equipment;
  targetRepsMin?: number;
  targetRepsMax?: number;
  targetRestSec?: number;
};

export type Workout = Timestamped & {
  name: string;
  routineId?: string;
  date: string;
  startedAt: number;
  endedAt?: number;
  durationSec: number;
  exercises: WorkoutExercise[];
  totalVolumeKg: number;
  totalSets: number;
  notes?: string;
  perceivedFatigue?: number;
};

export type RoutineExercise = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroup;
  order: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSec?: number;
};

export type Routine = Timestamped & {
  name: string;
  exercises: RoutineExercise[];
  weekdays?: number[];
};

export type Plan = Timestamped & {
  name: string;
  active: boolean;
  routineIds: string[];
};

export type BodyWeight = Timestamped & {
  date: string;
  loggedAt?: number;
  checkin?: boolean;
  forSunday?: string;
  weightKg: number;
  bodyFatPct?: number;
  notes?: string;
};

export type Measurement = Timestamped & {
  date: string;
  loggedAt?: number;
  checkin?: boolean;
  forSunday?: string;
  values: Partial<Record<MeasurementSite, number>>;
  notes?: string;
};

export type ProgressPhoto = Timestamped & {
  date: string;
  angle: PhotoAngle;
  storagePath: string;
  url: string;
  weightKg?: number;
  notes?: string;
};

export type AnalysisFinding = {
  title: string;
  detail: string;
  evidence: string;
};

export type AnalysisRecommendation = {
  title: string;
  detail: string;
  priority: Priority;
  category: 'training' | 'nutrition' | 'recovery' | 'tracking';
  evidence: string;
};

export type NutritionGuidance = {
  calorieTargetKcal?: number;
  proteinGPerKg?: number;
  proteinTotalG?: number;
  fatGPerKg?: number;
  carbsNote?: string;
  strategy: 'surplus' | 'deficit' | 'maintenance';
  rationale: string;
};

export type TrainingAdjustment = {
  muscle?: MuscleGroup;
  action: 'increase_volume' | 'decrease_volume' | 'maintain' | 'change_frequency' | 'change_duration' | 'deload';
  detail: string;
  evidence: string;
};

export type AnalysisInputSummary = {
  periodStart: string;
  periodEnd: string;
  workoutsCount: number;
  weightEntries: number;
  measurementEntries: number;
  activitiesCount?: number;
  dailyLogsCount?: number;
  photoIds: string[];
};

export type WeeklySummary = {
  wentWell: string[];
  toAdjust: string[];
  actions: { title: string; detail: string }[];
};

export type Analysis = Timestamped & {
  kind?: 'full' | 'weekly' | 'external';
  weekly?: WeeklySummary;
  model: string;
  goal: Goal;
  input: AnalysisInputSummary;
  summary: string;
  strengths: AnalysisFinding[];
  weaknesses: AnalysisFinding[];
  recommendations: AnalysisRecommendation[];
  trainingAdjustments: TrainingAdjustment[];
  nutrition: NutritionGuidance;
  disclaimer: string;
};

export type NewDoc<T extends Timestamped> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

export type Attendance = Timestamped & {
  date: string;
  type: ActivityType;
  note?: string;
};

export type CardioType = Exclude<ActivityType, 'strength'>;

export type Activity = Timestamped & {
  date: string;
  type: CardioType;
  durationMin: number;
  distanceKm?: number;
  avgHr?: number;
  kcal: number;
  kcalSource: 'estimated' | 'manual';
  notes?: string;
};

export type DailyLog = Timestamped & {
  date: string;
  steps?: number;
  sleepHours?: number;
  sleepQuality?: number;
  waterMl?: number;
  kcal?: number;
  proteinG?: number;
  carbG?: number;
  fatG?: number;
  foodNotes?: string;
  foodLoggedAt?: number;
};

export type RunKcalUse = 'estimated' | 'watch';

export type Run = Timestamped & {
  date: string;
  durationSec: number;
  distanceKm: number;
  rpe: number;
  avgHr?: number;
  maxHr?: number;
  kcalWatch?: number;
  kcalUse?: RunKcalUse;
  shinPain?: number;
  notes?: string;
  shoeId?: string;
  programWeek?: number;
  programSession?: number;
};

export type Shoe = Timestamped & {
  name: string;
  startKm: number;
  retireKm: number;
};
