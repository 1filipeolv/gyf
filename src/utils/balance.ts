import { Activity, BodyWeight, DailyLog, Run, UserProfile, Workout } from '../types';
import { addDays, fromDateKey } from './date';
import { DEFAULT_LOSS } from '../constants/effort';
import {
  buildTargets,
  effortMet,
  GoalKey,
  ageFromBirth,
  bmrMifflin,
  coveredSteps,
  KCAL_PER_KG,
  RUN_KCAL_BAND,
  runKcalUsed,
  stepsKcal,
  uncertaintyBand,
  workoutKcal,
} from './energy';
import { movingAvg, toPts, weeklyRate } from './trend';

export type EnergyInputs = {
  profile: UserProfile | null;
  weights: BodyWeight[];
  workouts: Workout[];
  activities: Activity[];
  dailyLogs: DailyLog[];
  runs?: Run[];
};

export type ProfileBasics = { sex: 'male' | 'female'; birthDate: string; heightCm: number };

export function profileBasics(p: UserProfile | null): ProfileBasics | null {
  if (!p?.sex || !p.birthDate || !p.heightCm) return null;
  return { sex: p.sex, birthDate: p.birthDate, heightCm: p.heightCm };
}

export function missingProfile(p: UserProfile | null, hasWeight: boolean): string[] {
  const out: string[] = [];
  if (!p?.sex) out.push('sexo');
  if (!p?.birthDate) out.push('data de nascimento');
  if (!p?.heightCm) out.push('altura');
  if (!hasWeight) out.push('peso (registre na tela Peso)');
  return out;
}

export function weightOn(weights: BodyWeight[], date: string): number | null {
  if (!weights.length) return null;
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  let found: BodyWeight | undefined;
  for (const w of sorted) if (w.date <= date) found = w;
  return (found ?? sorted[0]).weightKg;
}

export type DayEnergy = {
  date: string;
  weightKg: number;
  bmr: number;
  workout: number;
  activity: number;
  run: number;
  runWatch: boolean;
  steps: number;
  stepsCounted: number;
  total: number;
  intake: number | null;
  balance: number | null;
  band: number;
};

export function dayEnergy(date: string, inp: EnergyInputs): DayEnergy | null {
  const basics = profileBasics(inp.profile);
  const weightKg = weightOn(inp.weights, date);
  if (!basics || !weightKg) return null;
  const age = ageFromBirth(basics.birthDate, fromDateKey(date));
  const bmr = bmrMifflin(basics.sex, age, basics.heightCm, weightKg);
  const workout = inp.workouts
    .filter((w) => w.date === date)
    .reduce((a, w) => a + workoutKcal(w.durationSec, weightKg, effortMet(inp.profile?.effortLevel)), 0);
  const acts = inp.activities.filter((a) => a.date === date);
  const activity = acts.reduce((a, x) => a + x.kcal, 0);
  const dayRuns = (inp.runs ?? []).filter((r) => r.date === date);
  const run = dayRuns.reduce((a, r) => a + runKcalUsed(r, weightKg), 0);
  const runWatch = dayRuns.some((r) => r.kcalUse === 'watch' && !!r.kcalWatch);
  const log = inp.dailyLogs.find((l) => l.date === date);
  const steps = log?.steps ?? 0;
  const covered =
    acts.reduce((a, x) => a + coveredSteps(x.type, x.durationMin, x.distanceKm), 0) +
    dayRuns.reduce((a, r) => a + coveredSteps('run', r.durationSec / 60, r.distanceKm), 0);
  const stepsCounted = Math.max(0, steps - covered);
  const stepsK = stepsCounted > 0 ? stepsKcal(stepsCounted, weightKg) : 0;
  const total = bmr + workout + activity + run + stepsK;
  const intake = log?.kcal ?? null;
  return {
    date,
    weightKg,
    bmr,
    workout,
    activity,
    run,
    runWatch,
    steps: stepsK,
    stepsCounted,
    total,
    intake,
    balance: intake === null ? null : intake - total,
    band: uncertaintyBand(total, intake),
  };
}

export function runNote(e: Pick<DayEnergy, 'run' | 'runWatch'>): string | null {
  if (!(e.run > 0)) return null;
  const kcal = Math.round(e.run);
  if (e.runWatch) return `Inclui corrida: ${kcal} kcal (do relógio).`;
  return `Inclui corrida: ${kcal} kcal (estimativa, faixa ${Math.round(kcal * (1 - RUN_KCAL_BAND))} a ${Math.round(kcal * (1 + RUN_KCAL_BAND))}).`;
}

export function lastDays(today: string, n: number, inp: EnergyInputs): DayEnergy[] {
  const out: DayEnergy[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const e = dayEnergy(addDays(today, -i), inp);
    if (e) out.push(e);
  }
  return out;
}

export const MIN_FOOD_PCT = 0.7;
export const MIN_WEIGHINS = 8;
export const MIN_SPAN_DAYS = 14;

export type LearnedTdee = {
  tdee: number;
  confidence: 'medium' | 'high';
  avgIntake: number;
  slopeKgPerWeek: number;
  foodDays: number;
  weighIns: number;
  windowDays: number;
};

export type TdeeResult =
  | { ok: true; value: LearnedTdee; foodDays: number; weighIns: number }
  | { ok: false; reason: string; foodDays: number; weighIns: number };

export function learnedTdee(weights: BodyWeight[], logs: DailyLog[], end: string, windowDays = 28): TdeeResult {
  const from = addDays(end, -(windowDays - 1));
  const win = weights.filter((w) => w.date >= from && w.date <= end).sort((a, b) => a.date.localeCompare(b.date));
  const food = logs.filter((l) => l.date >= from && l.date <= end && l.kcal);
  const foodDays = food.length;
  const weighIns = win.length;
  const need = Math.ceil(windowDays * MIN_FOOD_PCT);
  if (foodDays < need) {
    return { ok: false, reason: `Faltam dias com alimentação registrada (${foodDays} de ${need} necessários em ${windowDays} dias).`, foodDays, weighIns };
  }
  if (weighIns < MIN_WEIGHINS) {
    return { ok: false, reason: `Faltam pesagens (${weighIns} de ${MIN_WEIGHINS} necessárias em ${windowDays} dias).`, foodDays, weighIns };
  }
  const span = (fromDateKey(win[win.length - 1].date).getTime() - fromDateKey(win[0].date).getTime()) / 86400000;
  if (span < MIN_SPAN_DAYS) {
    return { ok: false, reason: `As pesagens cobrem só ${Math.round(span)} dias (mínimo ${MIN_SPAN_DAYS}).`, foodDays, weighIns };
  }
  const rate = weeklyRate(movingAvg(toPts(win), 7), windowDays);
  if (rate === null) return { ok: false, reason: 'Tendência de peso indisponível.', foodDays, weighIns };
  const avgIntake = food.reduce((a, l) => a + (l.kcal as number), 0) / foodDays;
  const tdee = avgIntake - (rate / 7) * KCAL_PER_KG;
  if (tdee < 1000 || tdee > 6000) {
    return { ok: false, reason: 'Os dados ficaram inconsistentes (confira peso e alimentação).', foodDays, weighIns };
  }
  const confidence = foodDays / windowDays >= 0.85 && weighIns >= 14 ? 'high' : 'medium';
  return {
    ok: true,
    foodDays,
    weighIns,
    value: {
      tdee: Math.round(tdee),
      confidence,
      avgIntake: Math.round(avgIntake),
      slopeKgPerWeek: Math.round(rate * 100) / 100,
      foodDays,
      weighIns,
      windowDays,
    },
  };
}

export type TdeePoint = { date: string; tdee: number; confidence: 'medium' | 'high' };

export function tdeeSeries(weights: BodyWeight[], logs: DailyLog[], today: string, weeks = 8): TdeePoint[] {
  const out: TdeePoint[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const end = addDays(today, -7 * i);
    const r = learnedTdee(weights, logs, end);
    if (r.ok) out.push({ date: end, tdee: r.value.tdee, confidence: r.value.confidence });
  }
  return out;
}

export type Overrides = { kcal?: number; proteinG?: number; fatG?: number; useReal?: boolean };

export type EnergyBase = { value: number; estimate: number; real: number | null; source: 'real' | 'estimate'; bmr: number; weightKg: number };

export function energyBase(inp: EnergyInputs, today: string, useReal = false): EnergyBase | null {
  const e = dayEnergy(today, inp);
  if (!e) return null;
  const days = lastDays(today, 7, inp);
  const avg = days.length ? days.reduce((a, d) => a + d.total, 0) / days.length : 0;
  const estimate = Math.max(Math.round(avg), Math.round(e.bmr * 1.2));
  const t = learnedTdee(inp.weights, inp.dailyLogs, today);
  const real = t.ok ? t.value.tdee : null;
  const useR = useReal && real !== null;
  return { value: useR ? (real as number) : estimate, estimate, real, source: useR ? 'real' : 'estimate', bmr: e.bmr, weightKg: e.weightKg };
}

export function planTargets(inp: EnergyInputs, today: string, useReal = false) {
  const base = energyBase(inp, today, useReal);
  if (!base) return null;
  const goal = (inp.profile?.goal ?? 'maintenance') as GoalKey;
  const targets = buildTargets(goal, base.value, base.weightKg, base.bmr, inp.profile?.weeklyLossKg ?? DEFAULT_LOSS);
  return { base, targets };
}

export function autoTargets(inp: EnergyInputs, today: string, over: Overrides = {}): { kcal: number; proteinG: number } | null {
  const p = planTargets(inp, today, !!over.useReal);
  if (!p) return null;
  return { kcal: over.kcal ?? p.targets.kcal, proteinG: over.proteinG ?? p.targets.proteinG };
}

export type WeekSummary = {
  workoutHours: number;
  stepsAvg: number | null;
  expenditureAvg: number | null;
  intakeAvg: number | null;
  intakeDays: number;
  deficitReal: number | null;
  predictedKgWeek: number | null;
  actualKgWeek: number | null;
};

const meanOf = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export function weekSummary(today: string, inp: EnergyInputs): WeekSummary {
  const from = addDays(today, -6);
  const days = lastDays(today, 7, inp);
  const workoutHours = inp.workouts.filter((w) => w.date >= from && w.date <= today).reduce((a, w) => a + w.durationSec, 0) / 3600;
  const steps = inp.dailyLogs.filter((l) => l.date >= from && l.date <= today && l.steps).map((l) => l.steps as number);
  const withIntake = days.filter((d) => d.intake !== null);
  const deficitReal = withIntake.length >= 3 ? meanOf(withIntake.map((d) => d.total - (d.intake as number))) : null;
  const from28 = addDays(today, -27);
  const win = inp.weights.filter((w) => w.date >= from28 && w.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  return {
    workoutHours,
    stepsAvg: meanOf(steps),
    expenditureAvg: meanOf(days.map((d) => d.total)),
    intakeAvg: meanOf(withIntake.map((d) => d.intake as number)),
    intakeDays: withIntake.length,
    deficitReal,
    predictedKgWeek: deficitReal === null ? null : (-deficitReal * 7) / KCAL_PER_KG,
    actualKgWeek: weeklyRate(movingAvg(toPts(win), 7), 28),
  };
}
