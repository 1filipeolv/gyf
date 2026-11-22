import { addDays, fromDateKey } from './date';

type Mark = { date: string; checkin?: boolean; forSunday?: string };

export const targetSunday = (today: string) => addDays(today, -fromDateKey(today).getDay());

export const findCheckin = <T extends Mark>(list: T[], sunday: string): T | undefined =>
  list.find((x) => x.checkin && x.forSunday === sunday) ?? list.find((x) => !x.forSunday && x.date === sunday);

export const isCheckinDone = (list: Mark[], sunday: string) => !!findCheckin(list, sunday);

export const isLate = (recordDate: string, forSunday: string) => recordDate > forSunday;

export type CheckinBannerState = { sunday: string; late: boolean; first: boolean } | null;

export function checkinBannerState(weightsSinceSunday: Mark[], today: string, hasAnyWeight: boolean): CheckinBannerState {
  const sunday = targetSunday(today);
  if (isCheckinDone(weightsSinceSunday, sunday)) return null;
  return { sunday, late: today > sunday, first: !hasAnyWeight };
}
