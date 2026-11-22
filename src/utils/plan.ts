import { Plan, Workout } from '../types';
import { addDays } from './date';
import { mondayOf } from './calendar';

type PlanLike = Pick<Plan, 'routineIds'>;
type WorkoutLike = Pick<Workout, 'routineId' | 'startedAt' | 'date'>;

export const activePlan = <T extends Pick<Plan, 'active'>>(plans: T[]): T | null => plans.find((p) => p.active) ?? null;

export const planTarget = (plans: Pick<Plan, 'active' | 'routineIds'>[]): number | null => {
  const p = activePlan(plans);
  return p && p.routineIds.length > 0 ? p.routineIds.length : null;
};

export function nextDay(plan: PlanLike, workouts: WorkoutLike[]): string | null {
  if (!plan.routineIds.length) return null;
  const last = workouts
    .filter((w) => !!w.routineId && plan.routineIds.includes(w.routineId))
    .sort((a, b) => b.startedAt - a.startedAt)[0];
  if (!last) return plan.routineIds[0];
  const i = plan.routineIds.indexOf(last.routineId as string);
  return plan.routineIds[(i + 1) % plan.routineIds.length];
}

export function weekProgress(plan: PlanLike, workouts: WorkoutLike[], today: string) {
  const monday = mondayOf(today);
  const sunday = addDays(monday, 6);
  const inWeek = workouts.filter(
    (w) => !!w.routineId && plan.routineIds.includes(w.routineId) && w.date >= monday && w.date <= sunday
  );
  return {
    feitos: new Set(inWeek.map((w) => w.date)).size,
    meta: plan.routineIds.length,
    doneIds: [...new Set(inWeek.map((w) => w.routineId as string))],
  };
}

export function moveItem<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const c = [...list];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}
