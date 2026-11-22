import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { hasAnyWeight, listWeightsRange } from '../services/weights';
import { checkinBannerState, targetSunday } from '../utils/checkin';
import { toDateKey } from '../utils/date';

export type CheckinStatus = {
  status: 'loading' | 'done' | 'pending';
  sunday: string;
  late: boolean;
  first: boolean;
};

export function useCheckinStatus(): CheckinStatus {
  const { user } = useAuth();
  const [st, setSt] = useState<CheckinStatus>({ status: 'loading', sunday: targetSunday(toDateKey()), late: false, first: false });

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      const today = toDateKey();
      const sunday = targetSunday(today);
      Promise.all([listWeightsRange(user.uid, sunday, today), hasAnyWeight(user.uid)])
        .then(([range, any]) => {
          const b = checkinBannerState(range, today, any);
          setSt(b ? { status: 'pending', ...b } : { status: 'done', sunday, late: false, first: false });
        })
        .catch(() => {});
    }, [user])
  );

  return st;
}
