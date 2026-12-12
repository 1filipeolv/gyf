import { buildWeeks, compareLastWeeks, deltaTone, diff, evolutionCsv, EvolutionInput } from '../src/utils/evolution';
import { DailyLog } from '../src/types';
import { bestWeekStreak, comparePeriods, exerciseOptions, fatEstimate, fatLost, measureDiffs, milestones, navyBodyFat, strengthSeries, strengthSummary, weightProgress } from '../src/utils/progress';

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
check('csv: separador ; e cabecalho com acento', lines[0].includes('Abdômen (cm)') && lines[0].split(';').length === 17 && lines[0].endsWith('Corrida (km);Corrida (min)'));
check('csv: uma linha por semana', lines.length === rows.length + 1);
check('csv: virgula decimal e data BR', lines[2].startsWith('02/11/2026;82;-1;90;95;') || lines[2].startsWith('02/11/2026;82;-1,0'));
check('csv: sem dado = celula vazia, nunca 0', lines[lines.length - 1].split(';')[1] === '' && lines[lines.length - 1].split(';')[8] === '');

const W = (date: string, weightKg: number, extra: object = {}) => ({ date, weightKg, ...extra }) as never;
const M = (date: string, values: object) => ({ date, values }) as never;
const set = (reps: number, weightKg: number, extra: object = {}) => ({ reps, weightKg, completed: true, type: 'normal', ...extra });
const WK = (date: string, sets: object[], id = 'sup') => ({ date, exercises: [{ exerciseId: id, exerciseName: 'Supino', sets }] }) as never;

const nf = navyBodyFat('male', 180, 38, 90);
check('marinha homem 180/38/90 ~ 19,8%', nf !== null && Math.abs(nf - 19.8) < 0.3);
const nw = navyBodyFat('female', 165, 32, 75, 98);
check('marinha mulher plausivel', nw !== null && nw > 20 && nw < 40);
check('marinha mulher sem quadril = null', navyBodyFat('female', 165, 32, 75) === null);
check('marinha cintura <= pescoco = null', navyBodyFat('male', 180, 90, 80) === null);

const fi = { sex: 'male' as const, heightCm: 180, weights: [W('2026-09-01', 92), W('2026-11-15', 86.6)], measurements: [M('2026-09-01', { neck: 38, waist: 100 }), M('2026-11-15', { neck: 38, waist: 90 })] };
const fe = fatEstimate(fi);
check('gordura: faixa +-3 pontos', fe.ok && fe.est.high - fe.est.low === 6 && fe.est.source === 'formula');
check('gordura: gorda + magra = peso', fe.ok && Math.abs(fe.est.fatKg + fe.est.leanKg - 86.6) < 0.2);
const fl = fatLost(fi);
check('gordura perdida: faixa positiva', !!fl && fl.center > 0 && fl.low <= fl.center && fl.high >= fl.center);
const miss = fatEstimate({ ...fi, measurements: [M('2026-11-15', { waist: 90 })] });
check('sem pescoco: pede a medida, sem numero', !miss.ok && miss.missing.includes('pescoço'));
const sc = fatEstimate({ ...fi, weights: [W('2026-09-01', 92), W('2026-11-15', 86.6, { bodyFatPct: 18 })] });
check('balanca substitui a formula', sc.ok && sc.est.pct === 18 && sc.est.source === 'scale');

const wp = weightProgress([W('2026-10-01', 92), W('2026-10-20', 90), W('2026-11-03', 88.5), W('2026-11-10', 87.5), W('2026-11-17', 86.6)], 79, '2026-11-17');
check('progresso: faltam e percentual', !!wp && wp.remainingKg === 7.6 && !!wp.pctDone && Math.abs(wp.pctDone - 5.4 / 13) < 0.01);
check('progresso: ritmo negativo e previsao', !!wp && !!wp.ratePerWeek && wp.ratePerWeek < 0 && !!wp.etaDate);
check('progresso: sem peso = null', weightProgress([], 79, '2026-11-17') === null);
const wpUp = weightProgress([W('2026-10-01', 70), W('2026-11-17', 71)], 79, '2026-11-17');
check('progresso: ritmo errado nao prevê data', !!wpUp && wpUp.etaDate === null);

const wos = [
  WK('2026-10-01', [set(8, 60), set(10, 40, { type: 'warmup' })]),
  WK('2026-10-08', [set(8, 65)]),
  WK('2026-11-10', [set(6, 80, { isPR: true }), set(20, 50)]),
  WK('2026-11-10', [set(5, 30)], 'rem'),
];
check('exercicios treinados', exerciseOptions(wos).length === 2 && exerciseOptions(wos)[0].id === 'sup');
const ss = strengthSeries(wos, 'sup');
check('forca: 3 pontos em ordem', ss.length === 3 && ss[0].date === '2026-10-01');
check('forca: epley 8x60 = 76', ss[0].e1rm === 76);
check('forca: aquecimento ignorado', ss[0].bestWeight === 60);
check('forca: reps limitadas a 12', ss[2].e1rm === 96);
const sm = strengthSummary(wos, 'sup', '2026-11-17');
check('forca: variacao e recordes', !!sm && sm.changePct === 26.3 && sm.bestWeight === 80 && sm.recentPRs.length === 1);

const md = measureDiffs([M('2026-09-01', { waist: 100, neck: 38 }), M('2026-11-15', { waist: 90 })]);
check('medidas: antes e agora', md.find((d) => d.site === 'waist')?.diff === -10 && md.find((d) => d.site === 'neck')?.firstDate === '2026-09-01');

const cp = comparePeriods('2026-09-01', '2026-11-15', fi.weights, fi.measurements, [{ date: '2026-10-01' }, { date: '2026-11-02' }, { date: '2026-08-01' }] as never);
check('comparar: peso, medidas, treinos', cp.weightDiff === -5.4 && cp.sites.find((x) => x.site === 'waist')?.diff === -10 && cp.workouts === 2);

const tr = (d: string) => ({ date: d, exercises: [] }) as never;
check('sequencia: 4 semanas seguidas com meta 1', bestWeekStreak([tr('2026-10-05'), tr('2026-10-13'), tr('2026-10-20'), tr('2026-10-27'), tr('2026-11-10')], 1) === 4);
const ml = milestones({ weights: [W('2026-09-01', 92), W('2026-11-15', 89.5)], workouts: wos, weeklyTarget: 1, targetKg: 80 });
check('marcos: 2 kg feitos, 5 kg nao', ml.find((m) => m.key === 'kg2')?.done === true && ml.find((m) => m.key === 'kg5')?.done === false);
check('marcos: recorde de carga', ml.find((m) => m.key === 'pr')?.done === true);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
