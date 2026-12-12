import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { getProfile } from '../services/db';
import { listRuns } from '../services/runs';
import { listShoes } from '../services/shoes';
import { getLatestWeightKg } from '../services/weights';
import { Run, Shoe, UserProfile } from '../types';

export type RunData = {
  loaded: boolean;
  profile: UserProfile | null;
  runs: Run[];
  shoes: Shoe[];
  weightKg: number | null;
  reload: () => Promise<void>;
};

export function useRunData(): RunData {
  const { user } = useAuth();
  const [state, setState] = useState<Omit<RunData, 'reload'>>({ loaded: false, profile: null, runs: [], shoes: [], weightKg: null });

  const reload = useCallback(async () => {
    if (!user) return;
    const [profile, runs, shoes, weightKg] = await Promise.all([
      getProfile(user.uid).catch(() => null),
      listRuns(user.uid).catch(() => [] as Run[]),
      listShoes(user.uid).catch(() => [] as Shoe[]),
      getLatestWeightKg(user.uid).catch(() => null),
    ]);
    setState({ loaded: true, profile, runs, shoes, weightKg });
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { ...state, reload };
}
