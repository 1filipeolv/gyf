import { getProfile } from './db';
import { updateProfile } from './profile';
import { hasAnyWeight } from './weights';
import { listPlans } from './plans';
import { listWorkouts } from './workouts';
import { Gate } from '../utils/onboardingGate';

export async function evaluateGate(uid: string): Promise<Exclude<Gate, 'loading'>> {
  const p = await getProfile(uid);
  if (p?.onboardingDone) return 'done';
  if (p && p.onboardingDone === undefined) {
    const [w, plans, wk] = await Promise.all([hasAnyWeight(uid), listPlans(uid).catch(() => []), listWorkouts(uid, 1).catch(() => [])]);
    if (w || plans.length || wk.length) {
      await updateProfile(uid, { onboardingDone: true });
      return 'done';
    }
  }
  return 'needed';
}
