import { buildWeeks, compareLastWeeks, deltaTone, diff, evolutionCsv, EvolutionInput } from '../src/utils/evolution';
import { DailyLog } from '../src/types';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

const log = (date: string, p: Partial<DailyLog>) => ({ id: date, date, ...p }) as DailyLog;
const wo = (date: string, vol: number) => ({ date, totalVolumeKg: vol });

const base: EvolutionInput = {
  workouts: [wo('2026-11-02', 1000), wo('2026-11-04', 2000), wo('2026-11-09', 1500), wo('2026-11-10', 500), wo('2026-11-10', 700)],
  weights: [
    { date: '2026-11-01', weightKg: 83 },
    { date: '2026-11-03', weightKg: 82 },
    { date: '2026-11-15', weightKg: 81.5 },
    { date: '2026-11-17', weightKg: 80.9, forSunday: '2026-11-15' },
  ],
  measurements: [
    { date: '2026-11-08', values: { waist: 90, abdomen: 95 } },
    { date: '2026-11-22', values: { waist: 88.5 } },
  ],
  dailyLogs: [
    log('2026-11-02', { kcal: 2200, proteinG: 150, steps: 8000, sleepHours: 7 }),
    log('2026-11-03', { kcal: 1800, proteinG: 130, steps: 6000, sleepHours: 8 }),
    log('2026-11-04', { steps: 0 }),
    log('2026-11-10', { kcal: 2500, proteinG: 160 }),
  ],
  weeklyTarget: 4,
  kcalTarget: 2000,
  today: '2026-11-22',
};

const rows = buildWeeks(base);
const byStart = (s: string) => rows.find((r) => r.start === s)!;

check('linhas comecam na primeira semana com dado', rows[0].start === '2026-10-26');
check('ultima linha e a semana atual', rows[rows.length - 1].start === '2026-11-16' && rows[rows.length - 1].isCurrent);
check('semanas consecutivas, uma por segunda', rows.every((r, i) => i === 0 || r.start > rows[i - 1].start) && rows.length === 4);

const w1 = byStart('2026-10-26');
check('peso: media da semana (domingo 01 pertence a semana de 26/10)', w1.weightKg === 83 && w1.trainDays === 0);
const w2 = byStart('2026-11-02');
check('peso medio da semana 02/11', w2.weightKg === 82);
check('variacao vs semana anterior', w2.weightDelta === -1);
check('treinos: dias distintos', w2.trainDays === 2 && byStart('2026-11-09').trainDays === 2);
check('volume soma da semana', w2.volumeKg === 3000 && byStart('2026-11-09').volumeKg === 2700);
check('meta vem de weeklyTarget', rows.every((r) => r.target === 4));

check('kcal media so dos dias lancados', w2.kcalAvg === 2000 && w2.kcalDays === 2);
check('saldo = soma dos dias lancados', w2.kcalSaldo === 200 + -200);
check('proteina media', w2.proteinAvg === 140);
check('passos zero nao entra na media', w2.stepsAvg === 7000 && w2.stepsDays === 2);
check('sono medio 1 casa', w2.sleepAvg === 7.5);

const w3 = byStart('2026-11-09');
check('semana sem passos = null (nunca 0)', w3.stepsAvg === null && w3.sleepAvg === null && w3.stepsDays === 0);
check('saldo da semana de 1 dia', w3.kcalSaldo === 500);

const w4 = byStart('2026-11-16');
check('check-in atrasado conta na semana do forSunday', byStart('2026-11-09').weightKg === 81.2);
check('semana atual sem peso proprio fica null', w4.weightKg === null);
check('sem peso: variacao null', w4.weightDelta === null);
check('medida pega o ultimo valor da semana', w4.waistCm === 88.5 && w4.abdomenCm === null && w4.hipsCm === null);
check('medida semana 09/11 (registrada dia 08)', byStart('2026-11-02').waistCm === 90 && byStart('2026-11-02').abdomenCm === 95);
check('volume sem treino = null', w4.volumeKg === null && w4.kcalAvg === null && w4.kcalSaldo === null);
check('sem meta kcal nao ha saldo', buildWeeks({ ...base, kcalTarget: null }).every((r) => r.kcalSaldo === null));
check('sem dados = lista vazia', buildWeeks({ ...base, workouts: [], weights: [], measurements: [], dailyLogs: [] }).length === 0);
check('janela de 12 semanas (dado na 12a semana atras)', buildWeeks({ ...base, workouts: [wo('2026-09-01', 1)] }).length === 12);
check('dado fora da janela de 12 semanas e ignorado', buildWeeks({ ...base, workouts: [wo('2026-08-30', 1)] }).length === 4);

const cmp = compareLastWeeks(rows)!;
check('compara ultima semana completa com a anterior', cmp.last.start === '2026-11-09' && cmp.prev.start === '2026-11-02' && !cmp.partial);
const two = buildWeeks({ ...base, workouts: [wo('2026-11-17', 1)], weights: [], measurements: [], dailyLogs: [log('2026-11-10', { kcal: 2000 })] });
check('com so uma semana completa compara parcial', compareLastWeeks(two)?.partial === true);
check('menos de 2 semanas nao compara', compareLastWeeks(buildWeeks({ ...base, workouts: [wo('2026-11-17', 1)], weights: [], measurements: [], dailyLogs: [] })) === null);
check('diff com null', diff(null, 2) === null && diff(82, 83) === -1);

check('perda de gordura: peso cai = bom', deltaTone('weight', -0.8, 'fat_loss') === 'good');
check('perda de gordura: peso sobe = ruim', deltaTone('weight', 0.8, 'fat_loss') === 'bad');
check('hipertrofia: peso sobe = bom', deltaTone('weight', 0.5, 'hypertrophy') === 'good');
check('manutencao: peso neutro', deltaTone('weight', 2, 'maintenance') === 'neutral');
check('variacao minima e neutra', deltaTone('weight', 0.1, 'fat_loss') === 'neutral');
check('cintura cai em recomposicao = bom', deltaTone('waist', -1, 'recomposition') === 'good');
check('treinos sobem = bom, caem = ruim', deltaTone('workouts', 1, 'strength') === 'good' && deltaTone('workouts', -1, 'strength') === 'bad');
check('kcal sempre neutra', deltaTone('kcal', 500, 'fat_loss') === 'neutral');
check('sem delta = neutro', deltaTone('sleep', null, 'fat_loss') === 'neutral');

const csv = evolutionCsv(rows);
const lines = csv.split('\r\n');
check('csv: BOM', csv.charCodeAt(0) === 0xfeff);
check('csv: separador ; e cabecalho com acento', lines[0].includes('Abdômen (cm)') && lines[0].split(';').length === 15);
check('csv: uma linha por semana', lines.length === rows.length + 1);
check('csv: virgula decimal e data BR', lines[2].startsWith('02/11/2026;82;-1;90;95;') || lines[2].startsWith('02/11/2026;82;-1,0'));
check('csv: sem dado = celula vazia, nunca 0', lines[lines.length - 1].split(';')[1] === '' && lines[lines.length - 1].split(';')[8] === '');

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
