import { MuscleGroup, Routine, Run, Workout } from '../types';
import { RunSession } from '../constants/runProgram';
import { mondayOf } from './calendar';
import { addDays, fromDateKey } from './date';
import { PAIN_REPEAT_MAX, PAIN_REPEAT_MIN, PAIN_STOP_MIN, ProgramState, getProgramWeek, normalizeRunDays, runsInWeek } from './running';

export const LEG_MUSCLES: MuscleGroup[] = ['quadriceps', 'hamstrings', 'glutes', 'calves'];
export const LEG_SHARE = 0.5;
export const HIGH_RPE = 6;
export const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const NO_REST_DAYS = 7;

const em = (weekday: number) => `${weekday === 0 || weekday === 6 ? 'no' : 'na'} ${WEEKDAY_NAMES[weekday]}`;

export type RoutineLite = Pick<Routine, 'id' | 'name' | 'exercises' | 'weekdays'>;
export type WorkoutLite = Pick<Workout, 'date' | 'name' | 'exercises'>;

export function isLegDay(exercises: { primaryMuscle: MuscleGroup }[], name?: string): boolean {
  if (name && /\b(lower|perna|pernas|inferior)\b/i.test(name)) return true;
  if (!exercises.length) return false;
  return exercises.filter((e) => LEG_MUSCLES.includes(e.primaryMuscle)).length / exercises.length >= LEG_SHARE;
}

export type WeekGym = { name: string; legs: boolean; done: boolean };
export type WeekRunDay = { session: RunSession | null; week: number; done: boolean; km: number };
export type WeekDay = { date: string; weekday: number; isToday: boolean; gym: WeekGym | null; run: WeekRunDay | null };

export type LoadWarning = { id: 'stop' | 'shin' | 'legBeforeRun' | 'highEffort' | 'noRest'; kind: 'info' | 'warning'; text: string };

export type WeekPlanInput = {
  today: string;
  runDays?: number[];
  routines: RoutineLite[];
  routineIds: string[];
  workouts: WorkoutLite[];
  runs: Run[];
  state: ProgramState;
};

export type WeekPlan = { monday: string; days: WeekDay[]; warnings: LoadWarning[] };

const maxPain = (runs: Run[]): number | null => {
  const p = runs.map((r) => r.shinPain).filter((x): x is number => typeof x === 'number');
  return p.length ? Math.max(...p) : null;
};

export function buildWeekPlan(inp: WeekPlanInput): WeekPlan {
  const { today, state } = inp;
  const runDays = normalizeRunDays(inp.runDays);
  const monday = mondayOf(today);
  const plan = inp.routineIds.map((id) => inp.routines.find((r) => r.id === id)).filter((r): r is RoutineLite => !!r);
  const byWeekday = new Map<number, RoutineLite>();
  if (plan.some((r) => r.weekdays?.length)) {
    plan.forEach((r) => r.weekdays?.forEach((d) => !byWeekday.has(d) && byWeekday.set(d, r)));
  } else {
    const free = [1, 2, 3, 4, 5, 6, 0].filter((d) => !runDays.includes(d));
    plan.forEach((r, i) => free[i] !== undefined && byWeekday.set(free[i], r));
  }
  const sessions = state.started ? getProgramWeek(state.week).sessions : [];

  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const weekday = fromDateKey(date).getDay();
    const planned = byWeekday.get(weekday);
    const wk = inp.workouts.filter((w) => w.date === date);
    const rn = inp.runs.filter((r) => r.date === date);
    const gym: WeekGym | null =
      planned || wk.length
        ? wk.length
          ? { name: wk[0].name, legs: isLegDay(wk.flatMap((w) => w.exercises), planned?.name ?? wk[0].name), done: true }
          : { name: (planned as RoutineLite).name, legs: isLegDay((planned as RoutineLite).exercises, (planned as RoutineLite).name), done: false }
        : null;
    const idx = runDays.indexOf(weekday);
    const session = state.started && idx >= 0 ? sessions[idx] ?? null : null;
    const run: WeekRunDay | null = session || rn.length ? { session, week: state.week, done: rn.length > 0, km: rn.reduce((a, r) => a + r.distanceKm, 0) } : null;
    return { date, weekday, isToday: date === today, gym, run };
  });

  const warnings: LoadWarning[] = [];

  const recent = runsInWeek(inp.runs, addDays(today, -6)).filter((r) => r.date <= today);
  const pain7 = maxPain(recent);
  if (pain7 !== null && pain7 >= PAIN_STOP_MIN) {
    warnings.push({ id: 'stop', kind: 'warning', text: 'Dor forte na canela. Pare de correr e procure um fisioterapeuta ou médico. Este app não faz diagnóstico.' });
  }

  const curPain = maxPain(runsInWeek(inp.runs, monday));
  const prevPain = maxPain(runsInWeek(inp.runs, addDays(monday, -7)));
  const mid = (p: number | null) => p !== null && p >= PAIN_REPEAT_MIN && p <= PAIN_REPEAT_MAX;
  if (mid(curPain) && mid(prevPain)) {
    warnings.push({ id: 'shin', kind: 'warning', text: 'Dor de 3 a 4 na canela por duas semanas seguidas. Volte uma semana do programa e, se continuar, procure um fisioterapeuta.' });
  }

  days.forEach((d, i) => {
    const prev = days[i - 1];
    if (i > 0 && d.date >= today && d.run && !d.run.done && prev?.gym?.legs) {
      warnings.push({
        id: 'legBeforeRun',
        kind: 'warning',
        text: `Perna ${em(prev.weekday)} e corrida ${em(d.weekday)}. As pernas podem estar pesadas: vá mais devagar ou troque por caminhada.`,
      });
    }
  });

  const lastRuns = [...inp.runs]
    .filter((r) => r.date <= today && r.date >= addDays(today, -10))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, 3);
  if (lastRuns.length === 3 && lastRuns.every((r) => r.rpe >= HIGH_RPE)) {
    warnings.push({ id: 'highEffort', kind: 'warning', text: 'Três corridas seguidas com esforço 6 ou mais. Repita a semana mais devagar, no esforço 4 a 5.' });
  }

  const activeOn = (date: string): boolean => {
    const d = days.find((x) => x.date === date);
    if (d) return !!d.gym || !!d.run;
    return inp.workouts.some((w) => w.date === date) || inp.runs.some((r) => r.date === date);
  };
  let streak = 0;
  let touchesFuture = false;
  let noRest = false;
  for (let i = -6; i < 7; i++) {
    const date = addDays(monday, i);
    if (activeOn(date)) {
      streak++;
      if (date >= today) touchesFuture = true;
      if (streak >= NO_REST_DAYS && touchesFuture) noRest = true;
    } else {
      streak = 0;
      touchesFuture = false;
    }
  }
  if (noRest) {
    warnings.push({ id: 'noRest', kind: 'info', text: 'São 7 dias seguidos sem descanso completo. Se sentir as pernas pesadas, troque uma corrida por caminhada.' });
  }

  return { monday, days, warnings };
}
