import { RUN_PROGRAM, RUN_PROGRAM_WEEKS } from '../src/constants/runProgram';
import { dayEnergy } from '../src/utils/balance';
import { runFactor, runKcal, runKcalUsed, stepsKcal } from '../src/utils/energy';
import {
  effectiveHrMax,
  evaluateWeek,
  getProgramWeek,
  hrMaxEstimate,
  hrZone,
  longestRun,
  nextSession,
  normalizeRunDays,
  paceLabel,
  paceSecPerKm,
  programState,
  runDoc,
  sessionRunSec,
  sessionSec,
  sessionsLeft,
  shoeKm,
  shoeStatus,
  weekRunSec,
  weeklyVolume,
} from '../src/utils/running';
import { addDays } from '../src/utils/date';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

let seq = 0;
const mk = (date: string, over: Record<string, unknown> = {}) =>
  ({ id: `r${seq++}`, createdAt: seq, updatedAt: seq, date, durationSec: 1800, distanceKm: 3, rpe: 4, shinPain: 1, ...over }) as never;
const full = (monday: string, over: Record<string, unknown> = {}) => [mk(monday, over), mk(addDays(monday, 2), over), mk(addDays(monday, 5), over)];

const minutes = RUN_PROGRAM.map((w) => weekRunSec(w) / 60);
check('12 semanas', RUN_PROGRAM.length === RUN_PROGRAM_WEEKS && RUN_PROGRAM.every((w, i) => w.week === i + 1));
check('3 sessoes por semana (leve, curta, chave)', RUN_PROGRAM.every((w) => w.sessions.length === 3 && w.sessions.map((s) => s.role).join() === 'leve,curta,chave'));
check('trote por semana = documento', JSON.stringify(minutes) === JSON.stringify([22, 24.5, 27, 31, 37, 39, 46, 56, 66, 75, 83, 85]));
check('aumento semanal max 22%', minutes.every((m, i) => i === 0 || m / minutes[i - 1] - 1 <= 0.22));
check('semana 12 domingo = 30 min seguidos', sessionRunSec(getProgramWeek(12).sessions[2]) === 1800 && getProgramWeek(12).sessions[2].steps.filter((s) => s.kind === 'run').length === 1);
check('semana 1 quarta: 7 x (1 + 1,5) com 5 min antes e depois', (() => {
  const s = getProgramWeek(1).sessions[0];
  return s.steps.length === 16 && s.steps[0].kind === 'walk' && s.steps[0].sec === 300 && s.steps[1].sec === 60 && s.steps[2].sec === 90 && s.steps[15].sec === 300 && sessionSec(s) === 300 + 7 * 150 + 300;
})());
check('sessoes cabem em 1 hora', RUN_PROGRAM.every((w) => w.sessions.every((s) => sessionSec(s) <= 3600)));
check('toda semana tem dica', RUN_PROGRAM.every((w) => w.tip.length > 20 && w.tipTitle.length > 0));
check('semana fora do limite fica no intervalo', getProgramWeek(0).week === 1 && getProgramWeek(99).week === 12);

check('pace', paceSecPerKm(2820, 4.63) !== null && paceLabel(1800, 5) === '6:00 /km' && paceLabel(0, 5) === null && paceLabel(1800, 0) === null);

check('FC max estimada 21 anos = 193', hrMaxEstimate(21) === 193 && hrMaxEstimate(30) === 187);
check('FC max do perfil vence a estimada', effectiveHrMax({ runHrMax: 190, birthDate: '2005-01-01' }) === 190 && effectiveHrMax({ birthDate: '2005-06-01' }, new Date(2026, 11, 10)) === 193 && effectiveHrMax(null) === null);
check('zonas de FC', hrZone(100, 193)?.zone === 1 && hrZone(120, 193)?.zone === 2 && hrZone(150, 193)?.zone === 3 && hrZone(161, 193)?.zone === 4 && hrZone(180, 193)?.zone === 5 && hrZone(0, 193) === null && hrZone(150, 0) === null);

check('kcal: velocidade de corrida = 1 kcal/kg/km', runKcal(80, 5, 1800).kcal === 400 && runFactor(1800, 5) === 1);
check('kcal: faixa +-20%', runKcal(80, 5, 1800).low === 320 && runKcal(80, 5, 1800).high === 480);
check('kcal: caminhada = 0,5', runKcal(80, 2, 1800).kcal === 80 && runFactor(1800, 2) === 0.5);
check('kcal: mistura entre 5 e 8 km/h', near(runKcal(83, 4.63, 2820).kcal, 250, 1));
check('kcal: sem dados = 0', runKcal(0, 5, 1800).kcal === 0 && runKcal(80, 0, 1800).kcal === 0);
const rk = { distanceKm: 5, durationSec: 1800, kcalWatch: 401 };
check('kcal usada: estimada por padrao, relogio se escolhido', runKcalUsed(rk, 80) === 400 && runKcalUsed({ ...rk, kcalUse: 'watch' }, 80) === 401 && runKcalUsed({ ...rk, kcalUse: 'watch', kcalWatch: undefined }, 80) === 400);

const today = '2026-12-16';
const profile = { uid: 'u', name: 'a', email: '', sex: 'male', birthDate: '2005-06-01', heightCm: 178, goal: 'fat_loss', experience: 'beginner', weightUnit: 'kg', restTimerDefaultSec: 90, createdAt: 0, updatedAt: 0 } as never;
const base = { profile, weights: [{ id: 'w', date: today, weightKg: 80, createdAt: 0, updatedAt: 0 }] as never[], workouts: [] as never[], activities: [] as never[], dailyLogs: [{ date: today, steps: 8000 }] as never[] };
const e0 = dayEnergy(today, base);
const e1 = dayEnergy(today, { ...base, runs: [mk(today, { distanceKm: 5, durationSec: 1800 })] });
check('corrida entra no gasto do dia', !!e0 && !!e1 && e1.run === 400 && e0.run === 0 && e1.total === e0.total + 400 - (e0.steps - e1.steps));
check('passos da corrida nao contam em dobro', !!e1 && e1.stepsCounted === 8000 - 5750 && e1.steps === stepsKcal(2250, 80));
check('sem runs = igual a antes', !!e0 && dayEnergy(today, { ...base, runs: [] })!.total === e0.total);

check('dias padrao quarta, sabado, domingo', JSON.stringify(normalizeRunDays()) === '[3,6,0]' && JSON.stringify(normalizeRunDays([1, 1, 2])) === '[3,6,0]' && JSON.stringify(normalizeRunDays([2, 4, 6])) === '[2,4,6]');

const start = '2026-12-14';
const s0 = programState([], start, '2026-12-16');
check('inicio: semana 1, nada feito', s0.started && s0.week === 1 && s0.sessionsDone.length === 0 && sessionsLeft(s0) === 3);
check('antes do inicio nao comecou', !programState([], '2026-12-28', '2026-12-16').started);
const n0 = nextSession(s0, '2026-12-16');
check('proxima: sessao 1 na quarta', !!n0 && n0.session.index === 1 && n0.date === '2026-12-16' && !n0.late && n0.week === 1);
check('proxima atrasada na quinta', nextSession(s0, '2026-12-17')?.late === true);
const s1 = programState([mk('2026-12-16', { programSession: 1 })], start, '2026-12-17');
const n1 = nextSession(s1, '2026-12-17');
check('depois da sessao 1: sessao 2 no sabado', s1.sessionsDone.join() === '1' && n1?.session.index === 2 && n1.date === '2026-12-19' && !n1.late);
const s3 = programState(full('2026-12-14'), start, '2026-12-20');
check('3 feitas: sem proxima', sessionsLeft(s3) === 0 && nextSession(s3, '2026-12-20') === null);
check('sessoes sem numero preenchem em ordem', programState([mk('2026-12-16'), mk('2026-12-19')], start, '2026-12-20').sessionsDone.join() === '1,2');
check('domingo com dias personalizados', nextSession(s0, '2026-12-16', [1, 3, 5])?.date === '2026-12-14');

const wk = (m: string) => addDays(start, 7 * m.length);
check('avalia: tudo bem = avancar', evaluateWeek(full(start)).action === 'advance');
check('avalia: esforco 6 = repetir', evaluateWeek(full(start, { rpe: 6 })).action === 'repeat' && evaluateWeek(full(start, { rpe: 5 })).action === 'advance');
check('avalia: dor 2 avanca, 3 repete com 2 corridas', evaluateWeek(full(start, { shinPain: 2 })).action === 'advance' && evaluateWeek(full(start, { shinPain: 3 })).action === 'repeat' && evaluateWeek(full(start, { shinPain: 4 })).reduceTo2);
check('avalia: dor 3 a 4 duas semanas seguidas = voltar', evaluateWeek(full(start, { shinPain: 4 }), { pain: 1, incomplete: 0 }).action === 'back');
check('avalia: dor 5 = parar', evaluateWeek(full(start, { shinPain: 5 })).action === 'stop');
check('avalia: 2 de 3 = repetir; segunda vez = voltar', evaluateWeek(full(start).slice(0, 2)).action === 'repeat' && evaluateWeek(full(start).slice(0, 2), { pain: 0, incomplete: 1 }).action === 'back');
check('avalia: sem dor informada nao trava', evaluateWeek(full(start, { shinPain: undefined })).action === 'advance');

const adv = programState(full('2026-12-14'), start, '2026-12-21');
check('semana boa: vai para a 2', adv.week === 2 && adv.lastVerdict?.action === 'advance');
check('semana com esforco alto: repete a 1', programState(full('2026-12-14', { rpe: 7 }), start, '2026-12-21').week === 1);
const painRuns = [...full('2026-12-14'), ...full('2026-12-21', { shinPain: 3 }), ...full('2026-12-28', { shinPain: 4 })];
check('dor 3-4 duas semanas: repete e depois volta', programState(painRuns, start, '2026-12-28').week === 2 && programState(painRuns, start, '2027-01-04').week === 1);
const incRuns = [...full('2026-12-14'), ...full('2026-12-21'), ...full('2026-12-28').slice(0, 2), ...full('2027-01-04').slice(0, 1)];
check('duas semanas incompletas: volta 1', programState(incRuns, start, '2027-01-04').week === 3 && programState(incRuns, start, '2027-01-11').week === 2);
check('semana sem nenhuma corrida e ignorada', programState([], start, '2027-02-01').week === 1);
const stopped = programState(full('2026-12-14', { shinPain: 6 }), start, '2026-12-21');
check('dor forte: fica na semana e para', stopped.week === 1 && stopped.stopped && nextSession(stopped, '2026-12-21') === null);
const all12 = Array.from({ length: 12 }, (_, i) => full(addDays(start, i * 7))).flat();
const done = programState(all12, start, addDays(start, 12 * 7));
check('12 semanas boas: programa concluido', done.finished && done.week === 12 && nextSession(done, addDays(start, 84)) === null);
check('11 semanas boas: semana 12', programState(all12.slice(0, 33), start, addDays(start, 11 * 7)).week === 12);

const runs = [mk('2026-12-14', { distanceKm: 2, durationSec: 1500, shoeId: 'a' }), mk('2026-12-16', { distanceKm: 3.5, durationSec: 2400, shoeId: 'a' }), mk('2026-12-21', { distanceKm: 1, durationSec: 600, shoeId: 'b' })];
const vol = weeklyVolume(runs, '2026-12-14');
check('volume semanal', vol.km === 5.5 && vol.sec === 3900 && vol.sessions === 2 && weeklyVolume(runs, '2026-12-21').sessions === 1 && weeklyVolume(runs, '2026-12-28').sessions === 0);
check('maior corrida', longestRun(runs)?.durationSec === 2400 && longestRun(runs, '2026-12-20')?.durationSec === 600 && longestRun([]) === null);
check('km por tenis', shoeKm({ id: 'a', startKm: 10 } as never, runs) === 15.5 && shoeKm({ id: 'b', startKm: 0 } as never, runs) === 1 && shoeKm({ id: 'c', startKm: 3 } as never, runs) === 3);
const st = shoeStatus({ id: 'a', startKm: 10, retireKm: 600 } as never, runs);
check('situacao do tenis', st.km === 15.5 && st.remainingKm === 584.5 && !st.worn && shoeStatus({ id: 'a', startKm: 596, retireKm: 600 } as never, runs).worn);

const doc = runDoc({ date: '2026-12-16', durationSec: 1800.4, distanceKm: 3, rpe: 4, avgHr: 0, maxHr: undefined, notes: '  ', shinPain: 0, kcalWatch: 401 });
check('documento sem undefined e vazios', !Object.values(doc).includes(undefined as never) && !('avgHr' in doc) && !('notes' in doc) && doc.shinPain === 0 && doc.durationSec === 1800 && doc.kcalWatch === 401 && doc.kcalUse === 'estimated');
check('documento sem relogio nao grava kcalUse', !('kcalUse' in runDoc({ date: '2026-12-16', durationSec: 60, distanceKm: 1, rpe: 3, kcalUse: 'watch' })));

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
