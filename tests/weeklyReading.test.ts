import { weeklyReading } from '../src/utils/weeklyReading';
import { WeekRow } from '../src/utils/evolution';
import { DailyLog } from '../src/types';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

const row = (p: Partial<WeekRow>) =>
  ({ start: '2026-11-16', end: '2026-11-22', isCurrent: true, weightKg: 86.6, weightDelta: -0.4, waistCm: null, abdomenCm: null, hipsCm: null, trainDays: 3, target: 3, volumeKg: null, kcalAvg: null, kcalDays: 0, kcalSaldo: null, proteinAvg: null, stepsAvg: null, stepsDays: 0, sleepAvg: null, sleepDays: 0, ...p }) as WeekRow;
const lg = (date: string, proteinG?: number) => ({ id: date, date, proteinG }) as DailyLog;

const prev = row({ weightKg: 87, start: '2026-11-09', end: '2026-11-15' });
const full = weeklyReading({
  row: row({ kcalSaldo: -150, stepsAvg: 8100, sleepAvg: 6.2 }),
  prev,
  logs: [lg('2026-11-16', 150), lg('2026-11-17', 100), lg('2026-11-18', 90), lg('2026-11-19', 140), lg('2026-11-10', 50)],
  proteinTarget: 130,
  deficitReal: 430,
});
check('peso variou', full[0] === 'Seu peso variou −0,4 kg em relação à semana anterior.');
check('treinos com meta batida', full.some((l) => l.startsWith('Treinos: 3 de 3') && l.includes('batida')));
check('proteina abaixo em 2 de 4 dias (ignora outra semana)', full.some((l) => l === 'Proteína abaixo da meta em 2 dos 4 dias lançados.'));
check('saldo kcal com sinal', full.some((l) => l.includes('−150 kcal')));
check('deficit real', full.some((l) => l.includes('Déficit real médio: 430')));
check('sono abaixo de 7 h', full.some((l) => l.includes('abaixo de 7 h')));

const lean = weeklyReading({ row: row({ weightKg: null, weightDelta: null, trainDays: 1 }), prev: null, logs: [], proteinTarget: null, deficitReal: null });
check('sem peso avisa', lean[0] === 'Não há peso registrado nesta semana.');
check('sem dado nao inventa linhas', lean.length === 2 && lean[1] === 'Treinos: 1 de 3 feitos.');
const sup = weeklyReading({ row: row({}), prev, logs: [], proteinTarget: null, deficitReal: -200 });
check('superavit descrito', sup.some((l) => l.startsWith('Superávit médio: 200')));

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
