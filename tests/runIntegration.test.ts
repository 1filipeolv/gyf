import { buildDayMap, monthStats } from '../src/utils/calendar';
import { dayEnergy, runNote } from '../src/utils/balance';
import { buildWeeks, evolutionCsv } from '../src/utils/evolution';
import { runBlock } from '../src/utils/runEvolution';
import { weeklyReading } from '../src/utils/weeklyReading';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

let seq = 0;
const run = (date: string, over: Record<string, unknown> = {}) => ({ id: `r${seq++}`, createdAt: seq, updatedAt: seq, date, durationSec: 1800, distanceKm: 3, rpe: 4, shinPain: 1, ...over }) as never;

const profile = { uid: 'u', name: 'a', email: '', sex: 'male', birthDate: '1996-01-01', heightCm: 180, goal: 'fat_loss', experience: 'beginner', weightUnit: 'kg', restTimerDefaultSec: 90, createdAt: 0, updatedAt: 0 } as never;
const today = '2026-12-16';
const base = { profile, weights: [{ id: 'w', date: today, weightKg: 83, createdAt: 0, updatedAt: 0 }] as never[], workouts: [] as never[], activities: [] as never[], dailyLogs: [] as never[] };

const e0 = dayEnergy(today, base)!;
const e1 = dayEnergy(today, { ...base, runs: [run(today, { distanceKm: 3, durationSec: 1800 })] })!;
check('corrida de 3 km: gasto do dia sobe', e1.run > 0 && e1.total > e0.total && e1.run === Math.round(3 * 83 * (0.5 + 0.5 / 3)));
check('texto de estimativa com faixa', runNote(e1) === `Inclui corrida: ${Math.round(e1.run)} kcal (estimativa, faixa ${Math.round(e1.run * 0.8)} a ${Math.round(e1.run * 1.2)}).`);
const e2 = dayEnergy(today, { ...base, runs: [run(today, { kcalWatch: 401, kcalUse: 'watch' })] })!;
check('kcal do relogio quando escolhida', e2.run === 401 && e2.runWatch && runNote(e2) === 'Inclui corrida: 401 kcal (do relógio).');
check('sem corrida: sem texto', runNote(e0) === null && e0.runWatch === false);
check('duas corridas no dia somam', dayEnergy(today, { ...base, runs: [run(today), run(today)] })!.run === 2 * dayEnergy(today, { ...base, runs: [run(today)] })!.run);

const r1 = run('2026-12-20', { distanceKm: 3.1 });
const map = buildDayMap([], [], [], [r1, run('2026-12-20', { distanceKm: 1 }), run('2026-12-19')]);
check('calendario: dia com corrida tem tipo run e as corridas', map.get('2026-12-20')?.types.includes('run') === true && map.get('2026-12-20')?.runs.length === 2 && map.get('2026-12-19')?.runs.length === 1);
check('calendario: compatibilidade sem runs', buildDayMap([], [], []).size === 0);
const st = monthStats({ year: 2026, month: 12 }, map, '2026-12-31');
check('calendario: resumo do mes', st.runs === 3 && st.runKm === 7.1 && st.activeDays === 2);

const weeks = buildWeeks({
  workouts: [],
  weights: [{ date: '2026-12-14', weightKg: 83 }],
  measurements: [],
  dailyLogs: [],
  runs: [run('2026-12-14', { distanceKm: 2.5, durationSec: 1500 }), run('2026-12-16', { distanceKm: 3.1, durationSec: 1690 })],
  weeklyTarget: 4,
  kcalTarget: null,
  today: '2026-12-20',
});
const wk = weeks[weeks.length - 1];
check('planilha: km e minutos da semana', wk.runCount === 2 && wk.runKm === 5.6 && wk.runMin === 53);
check('planilha: semana so com corrida aparece', buildWeeks({ workouts: [], weights: [], measurements: [], dailyLogs: [], runs: [run('2026-12-16')], weeklyTarget: 4, kcalTarget: null, today: '2026-12-20' }).length === 1);
check('planilha: sem corrida fica vazio', buildWeeks({ workouts: [], weights: [{ date: '2026-12-14', weightKg: 83 }], measurements: [], dailyLogs: [], weeklyTarget: 4, kcalTarget: null, today: '2026-12-20' }).slice(-1)[0].runKm === null);
const csv = evolutionCsv(weeks).split('\r\n');
check('csv: colunas de corrida com virgula decimal', csv[0].endsWith('Corrida (km);Corrida (min)') && csv[csv.length - 1].endsWith(';5,6;53'));

const reading = weeklyReading({ row: wk, prev: null, logs: [], proteinTarget: null, deficitReal: null, runs: [run('2026-12-14', { distanceKm: 2.5, durationSec: 1500, rpe: 4, shinPain: 3 }), run('2026-12-16', { distanceKm: 3.1, durationSec: 1690, rpe: 5, shinPain: 1 })] });
check('leitura: corridas, esforco medio e aviso de canela', reading.some((t) => t === 'Corridas: 2 (5,6 km em 53 min 10 s...'.replace('53 min 10 s...', '53 min 10 s), esforço médio 4,5 de 10.')) && reading.some((t) => t.includes('Dor na canela chegou a 3') && t.includes('repita a semana')));
check('leitura: dor forte manda procurar profissional', weeklyReading({ row: wk, prev: null, logs: [], proteinTarget: null, deficitReal: null, runs: [run('2026-12-14', { shinPain: 6 })] }).some((t) => t.includes('fisioterapeuta ou médico')));
check('leitura: sem corridas, igual a antes', !weeklyReading({ row: wk, prev: null, logs: [], proteinTarget: null, deficitReal: null }).some((t) => t.startsWith('Corridas')));

const rs = [run('2026-12-14', { distanceKm: 2, durationSec: 1200, avgHr: 160, shinPain: 0 }), run('2026-12-16', { distanceKm: 4, durationSec: 2400, avgHr: 150, shinPain: 2 }), run('2026-12-19', { distanceKm: 3, durationSec: 1800, shinPain: 3 })];
const b = runBlock(rs, '2026-12-14', '2026-12-20');
check('bloco: totais, maior corrida e ritmo medio', b.total === 3 && b.longest?.distanceKm === 4 && b.avgPace === '10:00 /km' && b.thisWeekKm === 9);
check('bloco: km por semana comeca na primeira semana com corrida', b.weekly.length === 1 && b.weekly[0].km === 9);
check('bloco: FC so de quem tem FC, dor por corrida', b.hr.length === 2 && b.pain.map((p) => p.pain).join() === '0,2,3');
check('bloco: progresso do programa', b.programWeek === 1 && b.programWeeks === 12 && b.sessionsThisWeek === 3 && !b.finished);
check('bloco: programa nao iniciado', runBlock([], undefined, '2026-12-20').programWeek === null && runBlock([], undefined, '2026-12-20').total === 0);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
