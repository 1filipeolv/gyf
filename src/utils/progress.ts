import { BodyWeight, Measurement, MeasurementSite, Sex, Workout } from '../types';
import { SITE_LIST } from '../constants/measurements';
import { addDays } from './date';
import { mondayOf } from './calendar';
import { est1RM } from './stats';
import { movingAvg, toPts, weeklyRate } from './trend';

const r1 = (v: number) => Math.round(v * 10) / 10;
const half = (v: number) => Math.round(v * 2) / 2;
const byDate = <T extends { date: string }>(l: T[]) => [...l].sort((a, b) => a.date.localeCompare(b.date));

export type WeightProgress = {
  startKg: number;
  currentKg: number;
  targetKg: number | null;
  changeKg: number;
  remainingKg: number | null;
  pctDone: number | null;
  ratePerWeek: number | null;
  etaWeeks: number | null;
  etaDate: string | null;
};

export function weightProgress(weights: BodyWeight[], targetKg: number | null | undefined, today: string): WeightProgress | null {
  if (!weights.length) return null;
  const s = byDate(weights);
  const startKg = s[0].weightKg;
  const currentKg = s[s.length - 1].weightKg;
  const from = addDays(today, -27);
  const rate = weeklyRate(movingAvg(toPts(s.filter((w) => w.date >= from && w.date <= today)), 7), 28);
  const target = targetKg ?? null;
  const remainingKg = target === null ? null : r1(currentKg - target);
  let pctDone: number | null = null;
  if (target !== null && target !== startKg) pctDone = Math.min(1, Math.max(0, (startKg - currentKg) / (startKg - target)));
  let etaWeeks: number | null = null;
  let etaDate: string | null = null;
  if (remainingKg && rate && Math.sign(rate) === -Math.sign(remainingKg)) {
    const w = Math.ceil(Math.abs(remainingKg / rate));
    if (w <= 104) {
      etaWeeks = w;
      etaDate = addDays(today, w * 7);
    }
  }
  return { startKg, currentKg, targetKg: target, changeKg: r1(currentKg - startKg), remainingKg, pctDone, ratePerWeek: rate === null ? null : Math.round(rate * 100) / 100, etaWeeks, etaDate };
}

export function navyBodyFat(sex: Sex, heightCm: number, neckCm: number, waistCm: number, hipsCm?: number): number | null {
  const l = Math.log10;
  let bf: number;
  if (sex === 'male') {
    const d = waistCm - neckCm;
    if (d <= 0) return null;
    bf = 495 / (1.0324 - 0.19077 * l(d) + 0.15456 * l(heightCm)) - 450;
  } else {
    if (!hipsCm) return null;
    const d = waistCm + hipsCm - neckCm;
    if (d <= 0) return null;
    bf = 495 / (1.29579 - 0.35004 * l(d) + 0.221 * l(heightCm)) - 450;
  }
  if (!Number.isFinite(bf) || bf < 2 || bf > 60) return null;
  return r1(bf);
}

export const FORMULA_ERROR_PTS = 3;
export const SCALE_ERROR_PTS = 2;

export type FatEstimate = {
  pct: number;
  low: number;
  high: number;
  fatKg: number;
  leanKg: number;
  fatKgLow: number;
  fatKgHigh: number;
  weightKg: number;
  source: 'formula' | 'scale';
  date: string;
};

export type FatResult = { ok: true; est: FatEstimate } | { ok: false; missing: string[] };

const weightAtOrBefore = (sorted: BodyWeight[], date: string) => {
  let f: BodyWeight | undefined;
  for (const w of sorted) if (w.date <= date) f = w;
  return (f ?? sorted[0])?.weightKg ?? null;
};

const compose = (pct: number, errPts: number, weightKg: number, source: FatEstimate['source'], date: string): FatEstimate => {
  const low = Math.max(2, r1(pct - errPts));
  const high = r1(pct + errPts);
  return {
    pct,
    low,
    high,
    fatKg: r1((weightKg * pct) / 100),
    leanKg: r1(weightKg - (weightKg * pct) / 100),
    fatKgLow: r1((weightKg * low) / 100),
    fatKgHigh: r1((weightKg * high) / 100),
    weightKg,
    source,
    date,
  };
};

export type FatInputs = { sex?: Sex; heightCm?: number; weights: BodyWeight[]; measurements: Measurement[] };

const sitesFor = (sex: Sex): MeasurementSite[] => (sex === 'male' ? ['neck', 'waist'] : ['neck', 'waist', 'hips']);

export function formulaPct(sex: Sex, heightCm: number, m: Measurement): number | null {
  const v = m.values;
  if (!v.neck || !v.waist) return null;
  return navyBodyFat(sex, heightCm, v.neck, v.waist, v.hips);
}

export function fatTimeline(i: FatInputs): { date: string; pct: number; weightKg: number }[] {
  if (!i.sex || !i.heightCm || !i.weights.length) return [];
  const sw = byDate(i.weights);
  const out: { date: string; pct: number; weightKg: number }[] = [];
  for (const m of byDate(i.measurements)) {
    const pct = formulaPct(i.sex, i.heightCm, m);
    const w = weightAtOrBefore(sw, m.date);
    if (pct !== null && w !== null) out.push({ date: m.date, pct, weightKg: w });
  }
  return out;
}

export function fatEstimate(i: FatInputs): FatResult {
  const sw = byDate(i.weights);
  const scale = [...sw].reverse().find((w) => w.bodyFatPct && w.bodyFatPct > 0);
  if (scale) return { ok: true, est: compose(scale.bodyFatPct as number, SCALE_ERROR_PTS, scale.weightKg, 'scale', scale.date) };
  const missing: string[] = [];
  if (!i.sex) missing.push('sexo');
  if (!i.heightCm) missing.push('altura');
  if (!sw.length) missing.push('peso');
  const tl = fatTimeline(i);
  if (!tl.length) {
    const ms = byDate(i.measurements);
    const need = i.sex ? sitesFor(i.sex) : (['neck', 'waist'] as MeasurementSite[]);
    const names: Record<string, string> = { neck: 'pescoço', waist: 'cintura', hips: 'quadril' };
    need.forEach((s) => {
      if (!ms.some((m) => m.values[s])) missing.push(names[s]);
    });
    if (!missing.length) missing.push('medidas no mesmo dia (pescoço e cintura)');
    return { ok: false, missing };
  }
  const last = tl[tl.length - 1];
  const now = sw[sw.length - 1].weightKg;
  return { ok: true, est: compose(last.pct, FORMULA_ERROR_PTS, now, 'formula', last.date) };
}

export type FatLost = { low: number; high: number; center: number };

export function fatLost(i: FatInputs): FatLost | null {
  const tl = fatTimeline(i);
  if (tl.length < 2) return null;
  const a = tl[0];
  const b = tl[tl.length - 1];
  const center = (a.weightKg * a.pct) / 100 - (b.weightKg * b.pct) / 100;
  const band = Math.max(0.5, 0.015 * b.weightKg);
  return { center: r1(center), low: half(Math.max(0, center - band)), high: half(Math.max(0, center + band)) };
}

export type ExerciseOption = { id: string; name: string; sessions: number };

const workSets = (w: Workout, id: string) =>
  w.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets.filter((s) => s.completed && s.type !== 'warmup' && s.weightKg > 0 && s.reps > 0));

export function exerciseOptions(workouts: Workout[]): ExerciseOption[] {
  const m = new Map<string, ExerciseOption>();
  workouts.forEach((w) => {
    const seen = new Set<string>();
    w.exercises.forEach((e) => {
      if (seen.has(e.exerciseId)) return;
      if (!workSets(w, e.exerciseId).length) return;
      seen.add(e.exerciseId);
      const cur = m.get(e.exerciseId) ?? { id: e.exerciseId, name: e.exerciseName, sessions: 0 };
      cur.sessions += 1;
      m.set(e.exerciseId, cur);
    });
  });
  return [...m.values()].sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));
}

export type StrengthPoint = { date: string; e1rm: number; bestWeight: number };

export function strengthSeries(workouts: Workout[], exerciseId: string): StrengthPoint[] {
  const out: StrengthPoint[] = [];
  byDate(workouts).forEach((w) => {
    const sets = workSets(w, exerciseId);
    if (!sets.length) return;
    out.push({
      date: w.date,
      e1rm: r1(Math.max(...sets.map((s) => est1RM(s.weightKg, s.reps)))),
      bestWeight: Math.max(...sets.map((s) => s.weightKg)),
    });
  });
  return out;
}

export type StrengthSummary = {
  first: number;
  last: number;
  best1RM: number;
  bestWeight: number;
  changePct: number | null;
  recentPRs: { date: string; weightKg: number; reps: number }[];
};

export function strengthSummary(workouts: Workout[], exerciseId: string, today: string): StrengthSummary | null {
  const s = strengthSeries(workouts, exerciseId);
  if (!s.length) return null;
  const from = addDays(today, -29);
  const prs: StrengthSummary['recentPRs'] = [];
  byDate(workouts)
    .reverse()
    .forEach((w) => {
      if (w.date < from) return;
      w.exercises
        .filter((e) => e.exerciseId === exerciseId)
        .forEach((e) => e.sets.filter((x) => x.isPR && x.completed).forEach((x) => prs.push({ date: w.date, weightKg: x.weightKg, reps: x.reps })));
    });
  return {
    first: s[0].e1rm,
    last: s[s.length - 1].e1rm,
    best1RM: Math.max(...s.map((p) => p.e1rm)),
    bestWeight: Math.max(...s.map((p) => p.bestWeight)),
    changePct: s.length < 2 || !s[0].e1rm ? null : r1(((s[s.length - 1].e1rm - s[0].e1rm) / s[0].e1rm) * 100),
    recentPRs: prs.slice(0, 3),
  };
}

export type MeasureDiff = { site: MeasurementSite; first: number; last: number; diff: number; firstDate: string; lastDate: string };

export function measureDiffs(measurements: Measurement[]): MeasureDiff[] {
  const s = byDate(measurements);
  const out: MeasureDiff[] = [];
  SITE_LIST.forEach((site) => {
    const hits = s.filter((m) => m.values[site]);
    if (!hits.length) return;
    const a = hits[0];
    const b = hits[hits.length - 1];
    out.push({ site, first: a.values[site] as number, last: b.values[site] as number, diff: r1((b.values[site] as number) - (a.values[site] as number)), firstDate: a.date, lastDate: b.date });
  });
  return out;
}

export function bestWeekStreak(workouts: Workout[], minPerWeek: number): number {
  const counts = new Map<string, number>();
  workouts.forEach((w) => {
    const k = mondayOf(w.date);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  });
  const weeks = [...counts.entries()].filter(([, n]) => n >= minPerWeek).map(([k]) => k).sort();
  let best = 0;
  let run = 0;
  weeks.forEach((k, i) => {
    run = i > 0 && addDays(weeks[i - 1], 7) === k ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export type Milestone = { key: string; title: string; detail: string; done: boolean };

export function milestones(i: { weights: BodyWeight[]; workouts: Workout[]; weeklyTarget: number; targetKg?: number | null }): Milestone[] {
  const out: Milestone[] = [];
  const sw = byDate(i.weights);
  if (sw.length) {
    const start = sw[0].weightKg;
    const gain = i.targetKg != null && i.targetKg > start;
    const best = gain ? Math.max(...sw.map((w) => w.weightKg)) - start : start - Math.min(...sw.map((w) => w.weightKg));
    [2, 5, 10].forEach((n) =>
      out.push({
        key: `kg${n}`,
        title: gain ? `Primeiros ${n} kg ganhos` : `Primeiros ${n} kg perdidos`,
        detail: best >= n ? 'Conquistado' : `Faltam ${r1(n - Math.max(0, best))} kg`,
        done: best >= n,
      })
    );
  }
  const total = i.workouts.length;
  [1, 10, 50, 100].forEach((n) =>
    out.push({
      key: `w${n}`,
      title: n === 1 ? 'Primeiro treino' : `${n} treinos feitos`,
      detail: total >= n ? 'Conquistado' : `Faltam ${n - total}`,
      done: total >= n,
    })
  );
  let last: { name: string; w: number; r: number; date: string } | null = null;
  byDate(i.workouts).forEach((w) =>
    w.exercises.forEach((e) => e.sets.forEach((s) => s.isPR && s.completed && (last = { name: e.exerciseName, w: s.weightKg, r: s.reps, date: w.date })))
  );
  const pr = last as { name: string; w: number; r: number; date: string } | null;
  out.push({ key: 'pr', title: 'Recorde de carga', detail: pr ? `${pr.name}: ${pr.w} kg x ${pr.r}` : 'Bata um recorde em algum exercício', done: !!pr });
  const streak = bestWeekStreak(i.workouts, i.weeklyTarget);
  out.push({ key: 'streak4', title: '4 semanas seguidas na meta', detail: streak >= 4 ? `Melhor sequência: ${streak} semanas` : `Melhor sequência até agora: ${streak}`, done: streak >= 4 });
  return out;
}

export type PeriodCompare = {
  from: string;
  to: string;
  weightFrom: number | null;
  weightTo: number | null;
  weightDiff: number | null;
  sites: { site: MeasurementSite; from: number; to: number; diff: number }[];
  workouts: number;
};

export function comparePeriods(from: string, to: string, weights: BodyWeight[], measurements: Measurement[], workouts: Workout[]): PeriodCompare {
  const sw = byDate(weights);
  const wAt = (d: string) => {
    let f: BodyWeight | undefined;
    for (const w of sw) if (w.date <= d) f = w;
    return f?.weightKg ?? null;
  };
  const sm = byDate(measurements);
  const mAt = (site: MeasurementSite, d: string) => {
    let f: number | null = null;
    for (const m of sm) if (m.date <= d && m.values[site]) f = m.values[site] as number;
    return f;
  };
  const wf = wAt(from);
  const wt = wAt(to);
  const sites: PeriodCompare['sites'] = [];
  SITE_LIST.forEach((site) => {
    const a = mAt(site, from);
    const b = mAt(site, to);
    if (a !== null && b !== null) sites.push({ site, from: a, to: b, diff: r1(b - a) });
  });
  return {
    from,
    to,
    weightFrom: wf,
    weightTo: wt,
    weightDiff: wf !== null && wt !== null ? r1(wt - wf) : null,
    sites,
    workouts: workouts.filter((w) => w.date > from && w.date <= to).length,
  };
}
