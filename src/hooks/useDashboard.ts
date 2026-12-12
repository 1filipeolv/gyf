import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { getProfile } from '../services/db';
import { listWorkouts } from '../services/workouts';
import { listWeights } from '../services/weights';
import { listMeasurements } from '../services/measurements';
import { listPhotos } from '../services/photos';
import { listActivitiesRange } from '../services/activities';
import { listDailyLogs } from '../services/dailyLogs';
import { listPlans } from '../services/plans';
import { listRuns } from '../services/runs';
import { planTarget } from '../utils/plan';
import { addDays, toDateKey } from '../utils/date';
import { Activity, BodyWeight, DailyLog, Measurement, ProgressPhoto, Run, UserProfile, Workout } from '../types';

export type DashData = {
  profile: UserProfile | null;
  workouts: Workout[];
  weights: BodyWeight[];
  measurements: Measurement[];
  photos: ProgressPhoto[];
  activities: Activity[];
  dailyLogs: DailyLog[];
  runs: Run[];
  planTarget: number | null;
};

const empty: DashData = { profile: null, workouts: [], weights: [], measurements: [], photos: [], activities: [], dailyLogs: [], runs: [], planTarget: null };

export function useDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashData>(empty);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const today = toDateKey();
      const from = addDays(today, -90);
      const [profile, workouts, weights, measurements, photos, activities, dailyLogs, plans, runs] = await Promise.all([
        getProfile(user.uid),
        listWorkouts(user.uid),
        listWeights(user.uid),
        listMeasurements(user.uid),
        listPhotos(user.uid),
        listActivitiesRange(user.uid, from, today),
        listDailyLogs(user.uid, from, today),
        listPlans(user.uid).catch(() => []),
        listRuns(user.uid).catch(() => [] as Run[]),
      ]);
      setData({ profile, workouts, weights, measurements, photos, activities, dailyLogs, runs, planTarget: planTarget(plans) });
    } catch {
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return { ...data, loading, reload: load };
}