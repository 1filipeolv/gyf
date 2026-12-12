import { listByDateRange, listRecent, removeDoc, saveDoc } from './db';
import { Run } from '../types';
import { RunInput, runDoc } from '../utils/running';

export const listRuns = (uid: string, max = 300) => listRecent<Run>(uid, 'runs', max, 'date');

export const listRunsRange = (uid: string, from: string, to: string) => listByDateRange<Run>(uid, 'runs', from, to);

export const saveRun = (uid: string, r: RunInput) => saveDoc<Run>(uid, 'runs', { ...(r.id ? { id: r.id } : {}), ...runDoc(r) });

export const removeRun = (uid: string, id: string) => removeDoc(uid, 'runs', id);
