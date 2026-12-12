import { CardioType, EffortLevel, Run } from '../types';
import { DEFAULT_EFFORT, EFFORT_MET, MAX_DEFICIT_PCT } from '../constants/effort';

const RUN_POINTS: [number, number][] = [
  [6.4, 6],
  [8, 8.3],
  [9.7, 9.8],
  [11.3, 11],
  [12.9, 11.8],
  [14.5, 12.8],
  [16.1, 14.5],
];

const interp = (x: number, pts: [number, number][]) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
};

export const speedKmh = (durationMin: number, distanceKm?: number) =>
  distanceKm && distanceKm > 0 && durationMin > 0 ? distanceKm / (durationMin / 60) : null;

export function activityMet(type: CardioType, durationMin: number, distanceKm?: number): number {
  const v = speedKmh(durationMin, distanceKm);
  if (type === 'walk') {
    if (v === null) return 3.5;
    if (v < 3.2) return 2.8;
    if (v < 4.8) return 3.3;
    if (v < 5.6) return 3.8;
    if (v < 6.4) return 4.8;
    return 5.5;
  }
  if (type === 'run') return v === null ? 9 : interp(v, RUN_POINTS);
  if (type === 'bike') {
    if (v === null) return 7;
    if (v < 16) return 4;
    if (v < 19) return 6.8;
    if (v < 22) return 8;
    if (v < 26) return 10;
    return 12;
  }
  if (type === 'swim') {
    if (v === null) return 6.5;
    const per100 = 6 / v;
    if (per100 > 3) return 6;
    if (per100 > 2) return 7;
    return 8;
  }
  return 5;
};

export const estimateKcal = (type: CardioType, durationMin: number, distanceKm: number | undefined, weightKg: number) =>
  Math.round(activityMet(type, durationMin, distanceKm) * weightKg * (durationMin / 60));

export const WORKOUT_MET = 4;

export const effortMet = (effort?: EffortLevel) => EFFORT_MET[effort ?? DEFAULT_EFFORT] ?? EFFORT_MET[DEFAULT_EFFORT];

export const workoutKcal = (durationSec: number, weightKg: number, met: number = WORKOUT_MET) =>
  Math.round(met * weightKg * (durationSec / 3600));

export const stepsKcal = (steps: number, weightKg: number) => Math.round(steps * 0.00043 * weightKg);

const mmss = (sec: number) => {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function paceText(type: CardioType, durationMin: number, distanceKm?: number): string | null {
  if (!distanceKm || distanceKm <= 0 || durationMin <= 0) return null;
  if (type === 'swim') return `${mmss((durationMin * 60) / (distanceKm * 10))} /100m`;
  if (type === 'bike') return `${(distanceKm / (durationMin / 60)).toFixed(1).replace('.', ',')} km/h`;
  return `${mmss((durationMin * 60) / distanceKm)} /km`;
}

export const KCAL_PER_KG = 7700;

export const ageFromBirth = (birthDate: string, today: Date = new Date()) => {
  const [y, m, d] = birthDate.split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--;
  return age;
};

export const bmrMifflin = (sex: 'male' | 'female', age: number, heightCm: number, weightKg: number) =>
  Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161));

export const coveredSteps = (type: CardioType, durationMin: number, distanceKm?: number): number => {
  if (type === 'walk') return Math.round(distanceKm && distanceKm > 0 ? distanceKm * 1312 : durationMin * 100);
  if (type === 'run') return Math.round(distanceKm && distanceKm > 0 ? distanceKm * 1150 : durationMin * 160);
  return 0;
};

export const BAND_EXPENDITURE = 0.15;
export const BAND_INTAKE = 0.1;

export const uncertaintyBand = (expenditure: number, intake: number | null) =>
  Math.round(BAND_EXPENDITURE * expenditure + BAND_INTAKE * (intake ?? 0));

export type GoalKey = 'hypertrophy' | 'fat_loss' | 'recomposition' | 'strength' | 'maintenance';

type GoalRule = { adjust: number; protein: number; proteinRange: [number, number]; label: string };

export const GOAL_RULES: Record<GoalKey, GoalRule> = {
  fat_loss: { adjust: -0.2, protein: 2.2, proteinRange: [1.8, 2.4], label: 'Déficit moderado (cerca de 20%)' },
  hypertrophy: { adjust: 0.1, protein: 1.8, proteinRange: [1.6, 2.2], label: 'Superávit leve (cerca de 10%)' },
  recomposition: { adjust: -0.05, protein: 2, proteinRange: [1.8, 2.4], label: 'Quase manutenção (cerca de -5%)' },
  strength: { adjust: 0, protein: 1.8, proteinRange: [1.6, 2.2], label: 'Manutenção' },
  maintenance: { adjust: 0, protein: 1.6, proteinRange: [1.4, 2], label: 'Manutenção' },
};

export type Targets = {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbG: number;
  proteinRangeG: [number, number];
  adjustPct: number;
  label: string;
  flooredToBmr: boolean;
};

export function computeTargets(goal: GoalKey, tdee: number, weightKg: number, bmr: number): Targets {
  const rule = GOAL_RULES[goal] ?? GOAL_RULES.maintenance;
  const raw = Math.round(tdee * (1 + rule.adjust));
  const kcal = Math.max(raw, bmr);
  const proteinG = Math.round(rule.protein * weightKg);
  const fatG = Math.round(Math.max(0.8 * weightKg, (0.2 * kcal) / 9));
  const carbG = Math.max(0, Math.round((kcal - 4 * proteinG - 9 * fatG) / 4));
  return {
    kcal,
    proteinG,
    fatG,
    carbG,
    proteinRangeG: [Math.round(rule.proteinRange[0] * weightKg), Math.round(rule.proteinRange[1] * weightKg)],
    adjustPct: rule.adjust,
    label: rule.label,
    flooredToBmr: raw < bmr,
  };
}

export const dailyDeficit = (kgPerWeek: number) => Math.round((kgPerWeek * KCAL_PER_KG) / 7);

export type DeficitPlan = { deficit: number; requested: number; capped: boolean; kcal: number; belowBmr: boolean };

export function deficitTarget(expenditure: number, bmr: number, kgPerWeek: number): DeficitPlan {
  const requested = dailyDeficit(kgPerWeek);
  const cap = Math.round(expenditure * MAX_DEFICIT_PCT);
  const deficit = Math.min(requested, cap);
  const kcal = Math.round(expenditure - deficit);
  return { deficit, requested, capped: requested > cap, kcal, belowBmr: kcal < bmr };
}

export function buildTargets(goal: GoalKey, base: number, weightKg: number, bmr: number, lossKg: number): Targets & { plan: DeficitPlan | null } {
  const t = computeTargets(goal, base, weightKg, bmr);
  if (goal !== 'fat_loss') return { ...t, plan: null };
  const plan = deficitTarget(base, bmr, lossKg);
  const fatG = Math.round(Math.max(0.8 * weightKg, (0.2 * plan.kcal) / 9));
  const carbG = Math.max(0, Math.round((plan.kcal - 4 * t.proteinG - 9 * fatG) / 4));
  return {
    ...t,
    kcal: plan.kcal,
    fatG,
    carbG,
    adjustPct: -plan.deficit / base,
    label: `Déficit de ${plan.deficit} kcal por dia`,
    flooredToBmr: false,
    plan,
  };
}

export const RUN_NET_KCAL_PER_KG_KM = 1;
export const WALK_NET_KCAL_PER_KG_KM = 0.5;
export const RUN_FACTOR_WALK_KMH = 5;
export const RUN_FACTOR_RUN_KMH = 8;
export const RUN_KCAL_BAND = 0.2;

export type RunKcal = { kcal: number; low: number; high: number };

export function runFactor(durationSec: number, distanceKm: number): number {
  const v = speedKmh(durationSec / 60, distanceKm);
  if (v === null || v >= RUN_FACTOR_RUN_KMH) return RUN_NET_KCAL_PER_KG_KM;
  if (v <= RUN_FACTOR_WALK_KMH) return WALK_NET_KCAL_PER_KG_KM;
  const t = (v - RUN_FACTOR_WALK_KMH) / (RUN_FACTOR_RUN_KMH - RUN_FACTOR_WALK_KMH);
  return WALK_NET_KCAL_PER_KG_KM + t * (RUN_NET_KCAL_PER_KG_KM - WALK_NET_KCAL_PER_KG_KM);
}

export function runKcal(weightKg: number, distanceKm: number, durationSec: number): RunKcal {
  if (!(weightKg > 0) || !(distanceKm > 0)) return { kcal: 0, low: 0, high: 0 };
  const kcal = weightKg * distanceKm * runFactor(durationSec, distanceKm);
  return {
    kcal: Math.round(kcal),
    low: Math.round(kcal * (1 - RUN_KCAL_BAND)),
    high: Math.round(kcal * (1 + RUN_KCAL_BAND)),
  };
}

export function runKcalUsed(run: Pick<Run, 'distanceKm' | 'durationSec' | 'kcalWatch' | 'kcalUse'>, weightKg: number): number {
  if (run.kcalUse === 'watch' && run.kcalWatch && run.kcalWatch > 0) return Math.round(run.kcalWatch);
  return runKcal(weightKg, run.distanceKm, run.durationSec).kcal;
}
