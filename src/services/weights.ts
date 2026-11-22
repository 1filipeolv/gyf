import { orderBy } from 'firebase/firestore';
import { listByDateRange, listDocs, listRecent, removeDoc, saveDoc } from './db';
import { BodyWeight } from '../types';

export type CheckinMark = { forSunday: string };

export const listWeights = (uid: string) =>
  listDocs<BodyWeight>(uid, 'bodyWeights', orderBy('date', 'asc'));

export const listWeightsRange = (uid: string, from: string, to: string) =>
  listByDateRange<BodyWeight>(uid, 'bodyWeights', from, to);

export const hasAnyWeight = async (uid: string) => (await listRecent<BodyWeight>(uid, 'bodyWeights', 1, 'date')).length > 0;

export const saveWeight = (
  uid: string,
  date: string,
  weightKg: number,
  bodyFatPct?: number,
  loggedAt?: number,
  checkin?: CheckinMark
) =>
  saveDoc<BodyWeight>(uid, 'bodyWeights', {
    id: date,
    date,
    weightKg,
    ...(loggedAt ? { loggedAt } : {}),
    ...(bodyFatPct ? { bodyFatPct } : {}),
    ...(checkin ? { checkin: true, forSunday: checkin.forSunday } : {}),
  });

export const removeWeight = (uid: string, id: string) => removeDoc(uid, 'bodyWeights', id);

export const getLatestWeightKg = async (uid: string): Promise<number | null> => {
  const list = await listRecent<BodyWeight>(uid, 'bodyWeights', 1, 'date');
  return list[0]?.weightKg ?? null;
};
