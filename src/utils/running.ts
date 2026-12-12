import { Run, RunKcalUse, Shoe, UserProfile } from '../types';
import { RUN_DEFAULT_DAYS, RUN_PROGRAM, RUN_PROGRAM_WEEKS, RUN_SESSIONS_PER_WEEK, RunSession, RunStep, RunWeek } from '../constants/runProgram';
import { addDays } from './date';
import { ageFromBirth } from './energy';
import { weekStartKey } from './foodStatus';

export const RPE_MAX_ADVANCE = 5;
export const RPE_REPEAT_FROM = 6;
export const PAIN_OK_MAX = 2;
export const PAIN_REPEAT_MIN = 3;
export const PAIN_REPEAT_MAX = 4;
export const PAIN_STOP_MIN = 5;
export const HR_ZONE_LIMITS = [0.6, 0.7, 0.8, 0.9];

const mmss = (sec: number) => {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const paceSecPerKm = (durationSec: number, distanceKm: number): number | null =>
  durationSec > 0 && distanceKm > 0 ? durationSec / distanceKm : null;

export const paceLabel = (durationSec: number, distanceKm: number): string | null => {
  const p = paceSecPerKm(durationSec, distanceKm);
  return p === null ? null : `${mmss(p)} /km`;
};

export const hrMaxEstimate = (age: number) => Math.round(208 - 0.7 * age);

export function effectiveHrMax(profile: Pick<UserProfile, 'runHrMax' | 'birthDate'> | null, today?: Date): number | null {
  if (profile?.runHrMax && profile.runHrMax > 0) return profile.runHrMax;
  if (profile?.birthDate) return hrMaxEstimate(ageFromBirth(profile.birthDate, today));
  return null;
}

export type HrZone = { zone: 1 | 2 | 3 | 4 | 5; pct: number };

export function hrZone(hr: number, hrMax: number): HrZone | null {
  if (!(hr > 0) || !(hrMax > 0)) return null;
  const pct = hr / hrMax;
  const zone = (HR_ZONE_LIMITS.filter((l) => pct >= l).length + 1) as HrZone['zone'];
  return { zone, pct };
}

export const normalizeRunDays = (days?: number[]): number[] => {
  const ok = Array.isArray(days) && days.length === RUN_SESSIONS_PER_WEEK && new Set(days).size === days.length && days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  return ok ? (days as number[]) : RUN_DEFAULT_DAYS;
};

const dayOffset = (weekday: number) => (weekday + 6) % 7;

export const weekEndKey = (weekStart: string) => addDays(weekStart, 6);

export const runsInWeek = (runs: Run[], weekStart: string): Run[] => {
  const end = weekEndKey(weekStart);
  return runs.filter((r) => r.date >= weekStart && r.date <= end);
};

export type WeeklyVolume = { km: number; sec: number; sessions: number };

export function weeklyVolume(runs: Run[], weekStart: string): WeeklyVolume {
  const list = runsInWeek(runs, weekStart);
  return {
    km: Math.round(list.reduce((a, r) => a + r.distanceKm, 0) * 100) / 100,
    sec: list.reduce((a, r) => a + r.durationSec, 0),
    sessions: list.length,
  };
}

export function longestRun(runs: Run[], from?: string, to?: string): Run | null {
  const list = runs.filter((r) => (!from || r.date >= from) && (!to || r.date <= to));
  if (!list.length) return null;
  return list.reduce((best, r) => (r.durationSec > best.durationSec || (r.durationSec === best.durationSec && r.distanceKm > best.distanceKm) ? r : best));
}

export const shoeKm = (shoe: Pick<Shoe, 'id' | 'startKm'>, runs: Run[]): number =>
  Math.round((shoe.startKm + runs.filter((r) => r.shoeId === shoe.id).reduce((a, r) => a + r.distanceKm, 0)) * 10) / 10;

export type ShoeStatus = { km: number; remainingKm: number; pct: number; worn: boolean };

export function shoeStatus(shoe: Pick<Shoe, 'id' | 'startKm' | 'retireKm'>, runs: Run[]): ShoeStatus {
  const km = shoeKm(shoe, runs);
  const remainingKm = Math.round((shoe.retireKm - km) * 10) / 10;
  return { km, remainingKm, pct: shoe.retireKm > 0 ? Math.min(1, km / shoe.retireKm) : 0, worn: remainingKm <= 0 };
}

export const stepsSec = (steps: RunStep[], kind?: RunStep['kind']) => steps.filter((s) => !kind || s.kind === kind).reduce((a, s) => a + s.sec, 0);

export const sessionSec = (s: RunSession) => stepsSec(s.steps);

export const sessionRunSec = (s: RunSession) => stepsSec(s.steps, 'run');

export const weekRunSec = (w: RunWeek) => w.sessions.reduce((a, s) => a + sessionRunSec(s), 0);

export const getProgramWeek = (week: number): RunWeek => RUN_PROGRAM[Math.min(RUN_PROGRAM_WEEKS, Math.max(1, week)) - 1];

export type WeekAction = 'advance' | 'repeat' | 'back' | 'stop';

export type WeekVerdict = {
  action: WeekAction;
  reasons: string[];
  sessionsDone: number;
  maxRpe: number | null;
  maxPain: number | null;
  reduceTo2: boolean;
  painMid: boolean;
  incomplete: boolean;
};

export type Streaks = { pain: number; incomplete: number };

const maxOf = (vals: (number | undefined)[]): number | null => {
  const v = vals.filter((x): x is number => typeof x === 'number');
  return v.length ? Math.max(...v) : null;
};

export function evaluateWeek(weekRuns: Run[], streaks: Streaks = { pain: 0, incomplete: 0 }): WeekVerdict {
  const sessionsDone = Math.min(RUN_SESSIONS_PER_WEEK, weekRuns.length);
  const maxRpe = maxOf(weekRuns.map((r) => r.rpe));
  const maxPain = maxOf(weekRuns.map((r) => r.shinPain));
  const incomplete = sessionsDone < RUN_SESSIONS_PER_WEEK;
  const painMid = maxPain !== null && maxPain >= PAIN_REPEAT_MIN && maxPain <= PAIN_REPEAT_MAX;
  const reasons: string[] = [];
  if (maxPain !== null && maxPain >= PAIN_STOP_MIN) {
    reasons.push('Dor forte na canela: pare de correr e procure fisioterapeuta ou médico.');
    return { action: 'stop', reasons, sessionsDone, maxRpe, maxPain, reduceTo2: false, painMid: false, incomplete };
  }
  if (painMid) {
    reasons.push('Dor de 3 a 4 na canela: troque a corrida por caminhada, repita a semana e faça só 2 corridas.');
    return { action: streaks.pain >= 1 ? 'back' : 'repeat', reasons, sessionsDone, maxRpe, maxPain, reduceTo2: true, painMid, incomplete };
  }
  if (incomplete) {
    reasons.push(`Só ${sessionsDone} de ${RUN_SESSIONS_PER_WEEK} sessões feitas.`);
    return { action: streaks.incomplete >= 1 ? 'back' : 'repeat', reasons, sessionsDone, maxRpe, maxPain, reduceTo2: false, painMid, incomplete };
  }
  if (maxRpe !== null && maxRpe >= RPE_REPEAT_FROM) {
    reasons.push('Esforço acima de 5 de 10: repita a semana mais devagar.');
    return { action: 'repeat', reasons, sessionsDone, maxRpe, maxPain, reduceTo2: false, painMid, incomplete };
  }
  return { action: 'advance', reasons, sessionsDone, maxRpe, maxPain, reduceTo2: false, painMid, incomplete };
}

export type ProgramState = {
  started: boolean;
  finished: boolean;
  week: number;
  weekStart: string;
  sessionsDone: number[];
  lastVerdict: WeekVerdict | null;
  reduceTo2: boolean;
  stopped: boolean;
};

const doneSessions = (weekRuns: Run[]): number[] => {
  const used = new Set<number>();
  const loose: Run[] = [];
  [...weekRuns].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt).forEach((r) => {
    if (r.programSession && r.programSession >= 1 && r.programSession <= RUN_SESSIONS_PER_WEEK && !used.has(r.programSession)) used.add(r.programSession);
    else loose.push(r);
  });
  loose.forEach(() => {
    for (let i = 1; i <= RUN_SESSIONS_PER_WEEK; i++) {
      if (!used.has(i)) {
        used.add(i);
        break;
      }
    }
  });
  return [...used].sort((a, b) => a - b);
};

const declaredWeek = (list: Run[], fallback: number): number => {
  const w = list.map((x) => x.programWeek).filter((x): x is number => typeof x === 'number' && x >= 1 && x <= RUN_PROGRAM_WEEKS);
  return w.length ? Math.max(...w) : fallback;
};

export function programState(runs: Run[], startDate: string | undefined, today: string): ProgramState {
  const currentStart = weekStartKey(today);
  if (!startDate || startDate > weekEndKey(currentStart)) {
    return { started: false, finished: false, week: 1, weekStart: currentStart, sessionsDone: [], lastVerdict: null, reduceTo2: false, stopped: false };
  }
  let week = 1;
  let finished = false;
  let last: WeekVerdict | null = null;
  let streaks: Streaks = { pain: 0, incomplete: 0 };
  for (let ws = weekStartKey(startDate); ws < currentStart; ws = addDays(ws, 7)) {
    const list = runsInWeek(runs, ws);
    if (!list.length) continue;
    week = declaredWeek(list, week);
    const v = evaluateWeek(list, streaks);
    last = v;
    streaks = { pain: v.painMid ? streaks.pain + 1 : 0, incomplete: v.incomplete ? streaks.incomplete + 1 : 0 };
    if (v.action === 'advance') {
      if (week >= RUN_PROGRAM_WEEKS) finished = true;
      else week += 1;
    } else if (v.action === 'back') {
      week = Math.max(1, week - 1);
      streaks = { pain: 0, incomplete: 0 };
    }
  }
  const cur = runsInWeek(runs, currentStart);
  if (cur.length) week = declaredWeek(cur, week);
  const curVerdict = cur.length ? evaluateWeek(cur, streaks) : null;
  return {
    started: true,
    finished,
    week,
    weekStart: currentStart,
    sessionsDone: doneSessions(cur),
    lastVerdict: last,
    reduceTo2: !!(curVerdict?.reduceTo2 || last?.reduceTo2),
    stopped: curVerdict?.action === 'stop' || last?.action === 'stop',
  };
}

export type NextSession = { week: number; session: RunSession; date: string; late: boolean };

export function nextSession(state: ProgramState, today: string, runDays?: number[]): NextSession | null {
  if (state.finished || state.stopped) return null;
  const days = normalizeRunDays(runDays);
  const w = getProgramWeek(state.week);
  const pending = w.sessions.find((s) => !state.sessionsDone.includes(s.index));
  if (!pending) return null;
  const date = addDays(state.weekStart, dayOffset(days[pending.index - 1]));
  return { week: w.week, session: pending, date, late: date < today };
}

export const sessionsLeft = (state: ProgramState): number => Math.max(0, RUN_SESSIONS_PER_WEEK - state.sessionsDone.length);

export type RunInput = {
  id?: string;
  date: string;
  durationSec: number;
  distanceKm: number;
  rpe: number;
  avgHr?: number;
  maxHr?: number;
  kcalWatch?: number;
  kcalUse?: RunKcalUse;
  shinPain?: number;
  notes?: string;
  shoeId?: string;
  programWeek?: number;
  programSession?: number;
};

const pos = (n?: number) => (typeof n === 'number' && n > 0 ? n : undefined);

export function runDoc(r: RunInput) {
  const avgHr = pos(r.avgHr);
  const maxHr = pos(r.maxHr);
  const kcalWatch = pos(r.kcalWatch);
  const notes = r.notes?.trim();
  return {
    date: r.date,
    durationSec: Math.round(r.durationSec),
    distanceKm: r.distanceKm,
    rpe: r.rpe,
    ...(avgHr ? { avgHr } : {}),
    ...(maxHr ? { maxHr } : {}),
    ...(kcalWatch ? { kcalWatch, kcalUse: r.kcalUse ?? ('estimated' as RunKcalUse) } : {}),
    ...(typeof r.shinPain === 'number' ? { shinPain: r.shinPain } : {}),
    ...(notes ? { notes } : {}),
    ...(r.shoeId ? { shoeId: r.shoeId } : {}),
    ...(r.programWeek ? { programWeek: r.programWeek } : {}),
    ...(r.programSession ? { programSession: r.programSession } : {}),
  };
}

export type ShinAlert = { stop: boolean; text: string };

export function shinAlert(runs: Run[]): ShinAlert | null {
  const last = [...runs]
    .filter((r) => typeof r.shinPain === 'number')
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, 2);
  if (last.length < 2 || !last.every((r) => (r.shinPain as number) >= PAIN_REPEAT_MIN)) return null;
  if (last.some((r) => (r.shinPain as number) >= PAIN_STOP_MIN)) {
    return { stop: true, text: 'Dor forte na canela. Pare de correr e procure um fisioterapeuta ou médico. Este app não faz diagnóstico.' };
  }
  return {
    stop: false,
    text: 'Atenção na canela. Duas corridas seguidas com dor de 3 ou mais. Reduza a carga e repita a semana. Se continuar, procure um fisioterapeuta ou médico. Este app não faz diagnóstico.',
  };
}

export const SHOE_NEAR_PCT = 0.9;

export type ShoeAlert = { id: string; worn: boolean; text: string };

const kmText = (km: number) => String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function shoeAlerts(shoes: Shoe[], runs: Run[]): ShoeAlert[] {
  return shoes
    .filter((s) => s.retireKm > 0)
    .map((s) => ({ s, st: shoeStatus(s, runs) }))
    .filter(({ st }) => st.pct >= SHOE_NEAR_PCT)
    .map(({ s, st }) => ({
      id: s.id,
      worn: st.worn,
      text: st.worn
        ? `Hora de trocar o tênis. "${s.name}" chegou a ${kmText(st.km)} de ${kmText(s.retireKm)} km.`
        : `Hora de pensar em trocar o tênis. "${s.name}" está com ${kmText(st.km)} de ${kmText(s.retireKm)} km (${Math.round(st.pct * 100)}%).`,
    }));
}

export type IntroState = { step: number; signals: number[]; level: number | null; days: number[]; hour: number; shoeName: string; shoeStart: string; shoeRetire: string };

export const INTRO_STEPS = 5;
export const INTRO_DEFAULT: IntroState = { step: 0, signals: [], level: null, days: RUN_DEFAULT_DAYS, hour: 7, shoeName: '', shoeStart: '0', shoeRetire: '600' };

export function parseIntro(raw: string | null): 'done' | IntroState | null {
  if (raw === null) return null;
  if (raw === 'done') return 'done';
  if (raw === 'redo') return { ...INTRO_DEFAULT };
  try {
    const v = JSON.parse(raw);
    return { ...INTRO_DEFAULT, ...v, step: Math.min(INTRO_STEPS - 1, Math.max(0, Number(v?.step) || 0)) };
  } catch {
    return { ...INTRO_DEFAULT };
  }
}

export const needsIntro = (raw: string | null, hasProgram: boolean): boolean => {
  const p = parseIntro(raw);
  if (p === 'done') return false;
  if (p === null) return !hasProgram;
  return true;
};

export const sortRunDays = (days: number[]): number[] => [...days].sort((a, b) => dayOffset(a) - dayOffset(b));
