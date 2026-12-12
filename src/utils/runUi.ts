import { Run } from '../types';
import { RunSession, RunStep } from '../constants/runProgram';
import { PAIN_STOP_MIN, PAIN_REPEAT_MAX, PAIN_REPEAT_MIN, effectiveHrMax, hrZone, paceLabel } from './running';
import { runKcal, runKcalUsed } from './energy';

export function fmtSec(sec: number): string {
  const s = Math.round(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m === 0) return `${r} s`;
  return r === 0 ? `${m} min` : `${m} min ${r} s`;
}

export const mmss = (sec: number): string => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function parseDuration(text: string): number {
  const t = text.trim().replace(',', '.');
  if (!t) return 0;
  const parts = t.split(':');
  if (parts.length > 3 || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return 0;
  const n = parts.map(Number);
  if (n.length === 1) return Math.round(n[0] * 60);
  if (n.length === 2) return n[1] >= 60 ? 0 : Math.round(n[0] * 60 + n[1]);
  return n[1] >= 60 || n[2] >= 60 ? 0 : Math.round(n[0] * 3600 + n[1] * 60 + n[2]);
}

export const verb = (s: RunStep) => (s.kind === 'run' ? 'correr' : 'caminhar');

const sameStep = (a: RunStep, b: RunStep) => a.kind === b.kind && a.sec === b.sec;

export function describeSteps(steps: RunStep[]): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < steps.length) {
    const a = steps[i];
    const b = steps[i + 1];
    if (a.kind === 'run' && b && b.kind === 'walk') {
      let n = 1;
      while (steps[i + 2 * n] && steps[i + 2 * n + 1] && sameStep(steps[i + 2 * n], a) && sameStep(steps[i + 2 * n + 1], b)) n++;
      if (n > 1) {
        out.push(`${n} vezes: correr ${fmtSec(a.sec)} e caminhar ${fmtSec(b.sec)}`);
        i += 2 * n;
        continue;
      }
    }
    const first = `${verb(a)[0].toUpperCase()}${verb(a).slice(1)} ${fmtSec(a.sec)}`;
    out.push(first);
    i += 1;
  }
  return out;
}

export const describeSession = (s: RunSession): string[] => describeSteps(s.steps);

export const sessionSentence = (s: RunSession): string =>
  describeSession(s)
    .map((t, i) => (i === 0 ? t : `${t[0].toLowerCase()}${t.slice(1)}`))
    .join(', depois ');

export type GuidedPos = {
  index: number;
  stepSec: number;
  stepLeftSec: number;
  totalSec: number;
  elapsedSec: number;
  runDoneSec: number;
  done: boolean;
};

export function guidedPosition(steps: RunStep[], elapsedMs: number): GuidedPos {
  const totalSec = steps.reduce((a, s) => a + s.sec, 0);
  const elapsedSec = Math.max(0, elapsedMs / 1000);
  let acc = 0;
  let runDone = 0;
  for (let i = 0; i < steps.length; i++) {
    const end = acc + steps[i].sec;
    if (elapsedSec < end) {
      const into = elapsedSec - acc;
      if (steps[i].kind === 'run') runDone += into;
      return { index: i, stepSec: steps[i].sec, stepLeftSec: Math.ceil(end - elapsedSec), totalSec, elapsedSec, runDoneSec: Math.floor(runDone), done: false };
    }
    if (steps[i].kind === 'run') runDone += steps[i].sec;
    acc = end;
  }
  return { index: steps.length - 1, stepSec: steps[steps.length - 1]?.sec ?? 0, stepLeftSec: 0, totalSec, elapsedSec: totalSec, runDoneSec: Math.floor(runDone), done: true };
}

export const defaultMode = (weekday: number, runDays: number[]): 'run' | 'workout' => (runDays.includes(weekday) ? 'run' : 'workout');

export const RPE_LEGEND = [
  { max: 3, text: 'leve, fácil de conversar' },
  { max: 5, text: 'dá para conversar' },
  { max: 7, text: 'puxado' },
  { max: 9, text: 'muito puxado' },
  { max: 10, text: 'no limite' },
];

export const rpeLegend = (rpe: number): string => (RPE_LEGEND.find((l) => rpe <= l.max) ?? RPE_LEGEND[RPE_LEGEND.length - 1]).text;

export type PainNotice = { kind: 'info' | 'warning'; text: string } | null;

export function painNotice(pain: number): PainNotice {
  if (pain >= PAIN_STOP_MIN) return { kind: 'warning', text: 'Dor forte na canela. Pare de correr e procure um fisioterapeuta ou médico. Este app não faz diagnóstico.' };
  if (pain >= PAIN_REPEAT_MIN && pain <= PAIN_REPEAT_MAX) return { kind: 'info', text: 'Dor de 3 a 4: troque a próxima corrida por caminhada e repita a semana. Se continuar, procure um fisioterapeuta.' };
  return null;
}

export type RunSummary = {
  pace: string | null;
  zone: { zone: number; pctText: string } | null;
  est: { kcal: number; low: number; high: number } | null;
  watch: number | null;
  used: number | null;
  usedSource: 'estimated' | 'watch' | null;
};

export function runSummary(run: Run, weightKg: number | null, birthDate?: string, runHrMax?: number): RunSummary {
  const hrMax = effectiveHrMax({ runHrMax, birthDate });
  const z = run.avgHr && hrMax ? hrZone(run.avgHr, hrMax) : null;
  const est = weightKg ? runKcal(weightKg, run.distanceKm, run.durationSec) : null;
  const useWatch = run.kcalUse === 'watch' && !!run.kcalWatch;
  return {
    pace: paceLabel(run.durationSec, run.distanceKm),
    zone: z ? { zone: z.zone, pctText: `${Math.round(z.pct * 100)}% da máxima` } : null,
    est: est && est.kcal > 0 ? est : null,
    watch: run.kcalWatch ?? null,
    used: weightKg || useWatch ? runKcalUsed(run, weightKg ?? 0) : null,
    usedSource: useWatch ? 'watch' : est && est.kcal > 0 ? 'estimated' : null,
  };
}

export const MODE_LABELS = { workout: 'Musculação', run: 'Corrida', week: 'Semana' } as const;
