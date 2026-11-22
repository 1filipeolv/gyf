import { orderBy } from 'firebase/firestore';
import { getOne, listDocs, removeDoc, saveDoc } from './db';
import { NewDoc, Plan } from '../types';

export const listPlans = (uid: string) => listDocs<Plan>(uid, 'plans', orderBy('createdAt', 'desc'));

export const getPlan = (uid: string, id: string) => getOne<Plan>(uid, 'plans', id);

export const savePlan = (uid: string, data: NewDoc<Plan> & { id?: string; createdAt?: number }) =>
  saveDoc<Plan>(uid, 'plans', data);

export const removePlan = (uid: string, id: string) => removeDoc(uid, 'plans', id);

export async function setActivePlan(uid: string, plans: Plan[], id: string | null) {
  const changed = plans.filter((p) => p.active !== (p.id === id));
  await Promise.all(
    changed.map((p) =>
      savePlan(uid, { id: p.id, createdAt: p.createdAt, name: p.name, routineIds: p.routineIds, active: p.id === id })
    )
  );
}

export async function dropRoutineFromPlans(uid: string, routineId: string) {
  const plans = await listPlans(uid);
  await Promise.all(
    plans
      .filter((p) => p.routineIds.includes(routineId))
      .map((p) =>
        savePlan(uid, {
          id: p.id,
          createdAt: p.createdAt,
          name: p.name,
          active: p.active,
          routineIds: p.routineIds.filter((r) => r !== routineId),
        })
      )
  );
}

export async function appendRoutinesToPlan(uid: string, planId: string, routineIds: string[]) {
  const plan = await getPlan(uid, planId);
  if (!plan) return;
  await savePlan(uid, {
    id: plan.id,
    createdAt: plan.createdAt,
    name: plan.name,
    active: plan.active,
    routineIds: [...plan.routineIds, ...routineIds.filter((r) => !plan.routineIds.includes(r))],
  });
}
