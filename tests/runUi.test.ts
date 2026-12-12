import { getProgramWeek } from '../src/utils/running';
import { defaultMode, describeSession, fmtSec, guidedPosition, mmss, painNotice, parseDuration, rpeLegend, runSummary, sessionSentence } from '../src/utils/runUi';
import { programState } from '../src/utils/running';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

check('fmtSec', fmtSec(60) === '1 min' && fmtSec(90) === '1 min 30 s' && fmtSec(45) === '45 s' && fmtSec(1800) === '30 min');
check('mmss', mmss(0) === '0:00' && mmss(62) === '1:02' && mmss(1650) === '27:30');
check('duracao digitada', parseDuration('27:30') === 1650 && parseDuration('30') === 1800 && parseDuration('1:05:10') === 3910 && parseDuration('27,5') === 1650 && parseDuration('10:75') === 0 && parseDuration('abc') === 0 && parseDuration('') === 0);

const w1 = describeSession(getProgramWeek(1).sessions[0]);
check('roteiro semana 1', w1.join('|') === 'Caminhar 5 min|7 vezes: correr 1 min e caminhar 1 min 30 s|Caminhar 5 min');
check('roteiro semana 9 domingo', describeSession(getProgramWeek(9).sessions[2]).join('|') === 'Caminhar 5 min|Correr 15 min|Caminhar 3 min|Correr 12 min|Caminhar 5 min');
check('roteiro semana 12 domingo', describeSession(getProgramWeek(12).sessions[2]).join('|') === 'Caminhar 5 min|Correr 30 min|Caminhar 5 min');
check('roteiro semana 6 sabado (1 bloco)', describeSession(getProgramWeek(6).sessions[1]).join('|') === 'Caminhar 5 min|Correr 8 min|Caminhar 5 min');
check('frase', sessionSentence(getProgramWeek(12).sessions[2]) === 'Caminhar 5 min, depois correr 30 min, depois caminhar 5 min');

const steps = getProgramWeek(1).sessions[0].steps;
const at = (s: number) => guidedPosition(steps, s * 1000);
check('guiada: inicio', at(0).index === 0 && at(0).stepLeftSec === 300 && !at(0).done);
check('guiada: ultimo segundo do aquecimento', at(299).index === 0 && at(299).stepLeftSec === 1);
check('guiada: troca para correr aos 300 s', at(300).index === 1 && at(300).stepLeftSec === 60);
check('guiada: caminhar depois de 1 min de trote', at(361).index === 2 && at(361).stepLeftSec === 89);
check('guiada: tempo absoluto salta etapas', at(1000).index === 10 && at(1000).stepLeftSec === 50);
check('guiada: trote feito soma so correr', at(300 + 60 + 90 + 30).runDoneSec === 90);
const end = at(5000);
check('guiada: fim', end.done && end.elapsedSec === end.totalSec && end.totalSec === 1650 && end.runDoneSec === 420);
check('guiada: elapsed negativo vira 0', guidedPosition(steps, -5000).index === 0);

check('modo padrao', defaultMode(3, [3, 6, 0]) === 'run' && defaultMode(0, [3, 6, 0]) === 'run' && defaultMode(1, [3, 6, 0]) === 'workout');
check('legenda de esforco', rpeLegend(2) === 'leve, fácil de conversar' && rpeLegend(5) === 'dá para conversar' && rpeLegend(7) === 'puxado' && rpeLegend(10) === 'no limite');
check('aviso de dor', painNotice(2) === null && painNotice(3)?.kind === 'info' && painNotice(5)?.kind === 'warning' && painNotice(6)?.text.includes('procure um fisioterapeuta ou médico') === true);

const run = { id: 'r', createdAt: 1, updatedAt: 1, date: '2026-12-16', durationSec: 1650, distanceKm: 3, rpe: 4, avgHr: 142, kcalWatch: 401 } as never;
const sm = runSummary(run, 83, undefined, 193);
check('resumo: ritmo, zona, kcal', sm.pace === '9:10 /km' && sm.zone?.zone === 3 && sm.zone?.pctText === '74% da máxima' && !!sm.est && sm.est.kcal > 0 && sm.watch === 401 && sm.usedSource === 'estimated' && sm.used === sm.est.kcal);
check('resumo: relogio escolhido', runSummary({ ...(run as object), kcalUse: 'watch' } as never, 83, undefined, 193).used === 401);
check('resumo: sem peso nem FC', (() => { const s = runSummary({ ...(run as object), avgHr: undefined } as never, null); return s.zone === null && s.est === null && s.used === null; })());

const declared = [{ id: 'a', createdAt: 1, updatedAt: 1, date: '2026-12-14', durationSec: 1500, distanceKm: 2, rpe: 4, programWeek: 3 }, { id: 'b', createdAt: 2, updatedAt: 2, date: '2026-12-16', durationSec: 1500, distanceKm: 2, rpe: 4, programWeek: 3 }, { id: 'c', createdAt: 3, updatedAt: 3, date: '2026-12-19', durationSec: 1500, distanceKm: 2, rpe: 4, programWeek: 3 }] as never[];
check('semana escolhida pelo usuario vale no programa', programState(declared, '2026-12-14', '2026-12-21').week === 4 && programState(declared.slice(0, 1), '2026-12-14', '2026-12-16').week === 3);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
