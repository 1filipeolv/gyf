import { DailyLog, Run } from '../types';
import { fmtSec } from './runUi';
import { WeekRow } from './evolution';

const f1 = (v: number) => v.toFixed(1).replace('.', ',');
const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');
const sg = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d).replace('.', ',')}`;

export type ReadingInput = {
  row: WeekRow;
  prev: WeekRow | null;
  logs: DailyLog[];
  proteinTarget: number | null;
  deficitReal: number | null;
  runs?: Run[];
};

export function weeklyReading({ row, prev, logs, proteinTarget, deficitReal, runs = [] }: ReadingInput): string[] {
  const out: string[] = [];
  if (row.weightDelta !== null && prev?.weightKg != null) out.push(`Seu peso variou ${sg(row.weightDelta)} kg em relação à semana anterior.`);
  else if (row.weightKg === null) out.push('Não há peso registrado nesta semana.');
  out.push(`Treinos: ${row.trainDays} de ${row.target} feitos${row.trainDays >= row.target && row.target > 0 ? '. Meta da semana batida' : ''}.`);
  const wr = runs.filter((r) => r.date >= row.start && r.date <= row.end);
  if (wr.length) {
    const km = wr.reduce((a, r) => a + r.distanceKm, 0);
    const sec = wr.reduce((a, r) => a + r.durationSec, 0);
    const rpe = wr.reduce((a, r) => a + r.rpe, 0) / wr.length;
    out.push(`Corridas: ${wr.length} (${f1(km)} km em ${fmtSec(sec)}), esforço médio ${f1(rpe)} de 10.`);
    const pains = wr.map((r) => r.shinPain).filter((p): p is number => typeof p === 'number');
    const pain = pains.length ? Math.max(...pains) : 0;
    if (pain >= 5) out.push(`Dor na canela chegou a ${pain}: pare de correr e procure um fisioterapeuta ou médico.`);
    else if (pain >= 3) out.push(`Dor na canela chegou a ${pain}: repita a semana do programa antes de avançar.`);
  }
  if (proteinTarget) {
    const days = logs.filter((l) => l.date >= row.start && l.date <= row.end && l.proteinG);
    if (days.length) {
      const below = days.filter((l) => (l.proteinG as number) < proteinTarget).length;
      out.push(below ? `Proteína abaixo da meta em ${below} dos ${days.length} dias lançados.` : `Proteína na meta em todos os ${days.length} dias lançados.`);
    }
  }
  if (row.kcalSaldo !== null) out.push(`Saldo de calorias da semana: ${sg(row.kcalSaldo, 0)} kcal em relação à meta (+ passou, − ficou abaixo).`);
  if (deficitReal !== null) out.push(deficitReal >= 0 ? `Déficit real médio: ${n0(deficitReal)} kcal por dia.` : `Superávit médio: ${n0(Math.abs(deficitReal))} kcal por dia.`);
  if (row.stepsAvg !== null) out.push(`Média de ${n0(row.stepsAvg)} passos por dia.`);
  if (row.sleepAvg !== null) out.push(row.sleepAvg < 7 ? `Sono médio de ${f1(row.sleepAvg)} h, abaixo de 7 h.` : `Sono médio de ${f1(row.sleepAvg)} h.`);
  return out;
}
