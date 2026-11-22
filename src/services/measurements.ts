import { orderBy } from 'firebase/firestore';
import { listDocs, removeDoc, saveDoc } from './db';
import { Measurement, MeasurementSite } from '../types';
import { CheckinMark } from './weights';

export const listMeasurements = (uid: string) =>
  listDocs<Measurement>(uid, 'measurements', orderBy('date', 'asc'));

export const saveMeasurement = (
  uid: string,
  date: string,
  values: Partial<Record<MeasurementSite, number>>,
  loggedAt?: number,
  checkin?: CheckinMark
) =>
  saveDoc<Measurement>(uid, 'measurements', {
    id: date,
    date,
    values,
    ...(loggedAt ? { loggedAt } : {}),
    ...(checkin ? { checkin: true, forSunday: checkin.forSunday } : {}),
  });

export const removeMeasurement = (uid: string, id: string) => removeDoc(uid, 'measurements', id);
