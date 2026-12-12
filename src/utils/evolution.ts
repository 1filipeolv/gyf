import { BodyWeight, DailyLog, Goal, Measurement, MeasurementSite, Run, Workout } from '../types';
import { addDays, formatDateBR } from './date';
import { mondayOf } from './calendar';
import { periodBalance } from './foodStatus';
import { toCsv } from './csv';

export const EVOLUTION_WEEKS = 12;
export const EVOLUTION_SITES: MeasurementSite[] = ['waist', 'abdomen', 'hips'];

export type WeekRow = {
  start: string;
  end: string;
  isCurrent: boolean;
  weightKg: number | null;
  weightDelta: number | null;
  waistCm: number | null;
  abdomenCm: number | null;
  hipsCm: number | null;
  trainDays: number;
  target: number;
  volumeKg: number | null;
  kcalAvg: number | null;
  kcalDays: number;
  kcalSaldo: number | null;
  proteinAvg: number | null;
  stepsAvg: number | null;
  stepsDays: number;
  sleepAvg: number | null;
  sleepDays: number;
  runCount: number;
  runKm: number | null;
  runMin: number | null;
};

export type EvolutionInput = {
  workouts: Pick<Workout, 'date' | 'totalVolumeKg'>[];
  weights: Pick<BodyWeight, 'date' | 'weightKg' | 'forSunday'>[];
  measurements: Pick<Measurement, 'date' | 'values' | 'forSunday'>[];
  dailyLogs: DailyLog[];
  runs?: Pick<Run, 'date' | 'distanceKm' | 'durationSec'>[];
  weeklyTarget: number;
  kcalTarget: number | null;
  today: string;
  weeks?: number;
};

const round = (v: number, d: number) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

const avg = (vals: number[], d: number): number | null => (vals.length ? round(vals.reduce((a, b) => a + b, 0) / vals.length, d) : null);

export function buildWeeks(input: EvolutionInput): WeekRow[] {
  const { today, weeklyTarget, kcalTarget } = input;
  const n = input.weeks ?? EVOLUTION_WEEKS;
  const thisMonday = mondayOf(today);
  const rows: WeekRow[] = [];

  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(thisMonday, -7 * i);
    const end = addDays(start, 6);
    const inWeek = (d: string) => d >= start && d <= end;
    const keyOf = (x: { date: string; forSunday?: string }) => x.forSunday ?? x.date;

    const wk = input.workouts.filter((w) => inWeek(w.date));
    const ws = input.weights.filter((w) => inWeek(keyOf(w)));
    const ms = input.measurements.filter((m) => inWeek(keyOf(m))).sort((a, b) => a.date.localeCompare(b.date));
    const logs = input.dailyLogs.filter((l) => inWeek(l.date));
    const pick = (f: (l: DailyLog) => number | undefined) => logs.map(f).filter((v): v is number => !!v);
    const site = (s: MeasurementSite): number | null => {
      const v = [...ms].reverse().find((m) => !!m.values[s])?.values[s];
      return v ? round(v, 1) : null;
    };
    const rn = (input.runs ?? []).filter((r) => inWeek(r.date));
    const food = periodBalance(logs, start, end, kcalTarget, today);

    rows.push({
      start,
      end,
      isCurrent: i === 0,
      weightKg: ws.length ? round(ws.reduce((a, w) => a + w.weightKg, 0) / ws.length, 1) : null,
      weightDelta: null,
      waistCm: site('waist'),
      abdomenCm: site('abdomen'),
      hipsCm: site('hips'),
      trainDays: new Set(wk.map((w) => w.date)).size,
      target: weeklyTarget,
      volumeKg: wk.length ? Math.round(wk.reduce((a, w) => a + w.totalVolumeKg, 0)) : null,
      kcalAvg: avg(pick((l) => l.kcal), 0),
      kcalDays: pick((l) => l.kcal).length,
      kcalSaldo: kcalTarget && food.logged > 0 ? food.saldo : null,
      proteinAvg: avg(pick((l) => l.proteinG), 0),
      stepsAvg: avg(pick((l) => l.steps), 0),
      stepsDays: pick((l) => l.steps).length,
      sleepAvg: avg(pick((l) => l.sleepHours), 1),
      sleepDays: pick((l) => l.sleepHours).length,
      runCount: rn.length,
      runKm: rn.length ? round(rn.reduce((a, r) => a + r.distanceKm, 0), 1) : null,
      runMin: rn.length ? Math.round(rn.reduce((a, r) => a + r.durationSec, 0) / 60) : null,
    });
  }

  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    if (prev && r.weightKg !== null && prev.weightKg !== null) r.weightDelta = round(r.weightKg - prev.weightKg, 1);
  });

  const hasData = (r: WeekRow) =>
    r.trainDays > 0 || r.weightKg !== null || r.waistCm !== null || r.abdomenCm !== null || r.hipsCm !== null || r.kcalDays > 0 || r.stepsDays > 0 || r.sleepDays > 0 || r.runCount > 0;
  const first = rows.findIndex(hasData);
  return first < 0 ? [] : rows.slice(first);
}

export type Metric = 'weight' | 'waist' | 'workouts' | 'kcal' | 'steps' | 'sleep';
export type Tone = 'good' | 'bad' | 'neutral';

const EPS: Record<Metric, number> = { weight: 0.1, waist: 0.2, workouts: 0, kcal: 50, steps: 500, sleep: 0.2 };

export function deltaTone(metric: Metric, delta: number | null, goal: Goal | undefined): Tone {
  if (delta === null || Math.abs(delta) <= EPS[metric]) return 'neutral';
  const up = delta > 0;
  switch (metric) {
    case 'weight':
      if (goal === 'fat_loss') return up ? 'bad' : 'good';
      if (goal === 'hypertrophy') return up ? 'good' : 'bad';
      return 'neutral';
    case 'waist':
      if (goal === 'fat_loss' || goal === 'recomposition') return up ? 'bad' : 'good';
      return 'neutral';
    case 'workouts':
    case 'steps':
    case 'sleep':
      return up ? 'good' : 'bad';
    default:
      return 'neutral';
  }
}

export function compareLastWeeks(rows: WeekRow[]): { last: WeekRow; prev: WeekRow; partial: boolean } | null {
  if (rows.length < 2) return null;
  const done = rows.filter((r) => !r.isCurrent);
  if (done.length >= 2) return { last: done[done.length - 1], prev: done[done.length - 2], partial: false };
  return { last: rows[rows.length - 1], prev: rows[rows.length - 2], partial: true };
}

export const diff = (a: number | null, b: number | null, d = 1): number | null => (a === null || b === null ? null : round(a - b, d));

export function evolutionCsv(rows: WeekRow[]): string {
  return toCsv(
    [
      'Semana (segunda)',
      'Peso médio (kg)',
      'Variação vs semana anterior (kg)',
      'Cintura (cm)',
      'Abdômen (cm)',
      'Quadril (cm)',
      'Treinos feitos',
      'Meta de treinos',
      'Volume total (kg)',
      'Kcal média (dias lançados)',
      'Dias com kcal',
      'Saldo kcal da semana',
      'Proteína média (g)',
      'Passos médios',
      'Sono médio (h)',
      'Corrida (km)',
      'Corrida (min)',
    ],
    rows.map((r) => [
      formatDateBR(r.start),
      r.weightKg,
      r.weightDelta,
      r.waistCm,
      r.abdomenCm,
      r.hipsCm,
      r.trainDays,
      r.target,
      r.volumeKg,
      r.kcalAvg,
      r.kcalDays,
      r.kcalSaldo,
      r.proteinAvg,
      r.stepsAvg,
      r.sleepAvg,
      r.runKm,
      r.runMin,
    ])
  );
}
