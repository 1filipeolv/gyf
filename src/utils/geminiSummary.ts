import { GOAL_LABELS } from '../constants/profile';
import { Goal } from '../types';
import { WeekRow } from './evolution';

const v = (x: number | null, d = 1, u = '') => (x === null ? 'sem registro' : `${x.toFixed(d).replace('.', ',')}${u}`);
const dm = (k: string) => `${k.slice(8)}/${k.slice(5, 7)}`;

export type GeminiProfile = { goal?: Goal; targetWeightKg?: number; heightCm?: number };

export function geminiText(p: GeminiProfile, rows: WeekRow[], weeks = 12): string {
  const list = rows.slice(-Math.min(12, Math.max(4, weeks)));
  const lines = list.map(
    (r) =>
      `- Semana de ${dm(r.start)}: peso ${v(r.weightKg, 1, ' kg')}; cintura ${v(r.waistCm, 1, ' cm')}; treinos ${r.trainDays}/${r.target}; volume ${v(r.volumeKg, 0, ' kg')}; kcal média ${v(r.kcalAvg, 0)} (${r.kcalDays} dias); proteína ${v(r.proteinAvg, 0, ' g')}; passos ${v(r.stepsAvg, 0)}; sono ${v(r.sleepAvg, 1, ' h')}`
  );
  return [
    'Você é um treinador e nutricionista esportivo atencioso. Analise a minha evolução semanal abaixo.',
    `Objetivo: ${p.goal ? GOAL_LABELS[p.goal] : 'não informado'}${p.targetWeightKg ? `; peso meta ${p.targetWeightKg} kg` : ''}${p.heightCm ? `; altura ${p.heightCm} cm` : ''}.`,
    '',
    `Dados das últimas ${list.length} semanas (semana de segunda a domingo; "sem registro" significa que não anotei, não que o valor é zero):`,
    ...lines,
    '',
    'Peço: 1) pontos fortes; 2) pontos a melhorar; 3) próximos passos simples para as próximas 4 semanas.',
    'Regras: use só os dados acima, não invente causas, avise quando faltar dado, não prescreva dieta detalhada nem suplementos e responda em português simples.',
  ].join('\n');
}
