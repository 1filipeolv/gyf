import { RUN_LEARN, getLearn } from '../src/constants/runLearn';
import { TUTORIALS } from '../src/constants/tutorials';
import { RUN_PROGRAM } from '../src/constants/runProgram';
import { INTRO_DEFAULT, INTRO_STEPS, needsIntro, parseIntro, shinAlert, shoeAlerts, sortRunDays } from '../src/utils/running';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

let seq = 0;
const run = (date: string, pain?: number, over: Record<string, unknown> = {}) => ({ id: `r${seq++}`, createdAt: seq, updatedAt: seq, date, durationSec: 1500, distanceKm: 3, rpe: 4, ...(pain === undefined ? {} : { shinPain: pain }), ...over }) as never;
const shoe = (startKm: number, retireKm: number, name = 'Tênis de corrida') => ({ id: 's1', name, startKm, retireKm, createdAt: 0, updatedAt: 0 }) as never;

check('tutorial run tem 3 cartoes', TUTORIALS.run.length === 3 && TUTORIALS.run.every((s) => s.title.length > 0 && s.text.length > 20));
check('10 temas, ids unicos', RUN_LEARN.length === 10 && new Set(RUN_LEARN.map((t) => t.id)).size === 10);
check('todo tema tem texto e fonte', RUN_LEARN.every((t) => t.title.length > 0 && t.blocks.length >= 2 && t.blocks.every((b) => b.t.length > 10) && t.source.length > 15));
check('temas pedidos existem', ['pisada', 'postura', 'cadencia', 'canela', 'tenis', 'aquecimento', 'calor', 'recuperacao', 'forca', 'medico'].every((id) => !!getLearn(id)) && getLearn('x') === undefined);
check('textos de saude avisam que nao sao diagnostico', getLearn('canela')?.warn === true && getLearn('medico')?.warn === true && getLearn('canela')?.blocks.some((b) => b.t.includes('fisioterapeuta ou médico')) === true);
check('canela usa os limites do programa', getLearn('canela')?.blocks.some((b) => b.t.includes('3 a 4') && b.t.includes('5 ou mais')) === true);
check('semana do programa tem dica e titulo para todas as 12', RUN_PROGRAM.length === 12 && RUN_PROGRAM.every((w) => w.tip.length > 20 && w.tipTitle.length > 0));
check('dicas diferentes a cada semana', new Set(RUN_PROGRAM.map((w) => w.tip)).size === 12);

check('dor 7 duas vezes seguidas: faixa de parar', shinAlert([run('2026-12-14', 7), run('2026-12-16', 7)])?.stop === true);
const att = shinAlert([run('2026-12-14', 3), run('2026-12-16', 4)]);
check('dor 3 e 4: faixa de atencao, sem diagnostico', !!att && !att.stop && att.text.includes('repita a semana') && att.text.includes('fisioterapeuta ou médico') && att.text.includes('não faz diagnóstico'));
check('so a ultima dor alta nao dispara', shinAlert([run('2026-12-14', 1), run('2026-12-16', 5)]) === null && shinAlert([run('2026-12-14', 5), run('2026-12-16', 2)]) === null);
check('uma corrida so nao dispara', shinAlert([run('2026-12-16', 6)]) === null && shinAlert([]) === null);
check('corridas sem dor informada sao ignoradas', shinAlert([run('2026-12-14', 3), run('2026-12-15'), run('2026-12-16', 3)]) !== null);
check('so conta as duas ultimas', shinAlert([run('2026-12-10', 6), run('2026-12-14', 1), run('2026-12-16', 4)]) === null);

check('tenis a 89%: sem aviso', shoeAlerts([shoe(0, 600)], [run('2026-12-16', 0, { distanceKm: 534, shoeId: 's1' })]).length === 0);
const near = shoeAlerts([shoe(540, 600)], []);
check('tenis a 90%: pensar em trocar', near.length === 1 && !near[0].worn && near[0].text === 'Hora de pensar em trocar o tênis. "Tênis de corrida" está com 540 de 600 km (90%).');
const worn = shoeAlerts([shoe(600, 600)], []);
check('tenis a 100%: hora de trocar', worn.length === 1 && worn[0].worn && worn[0].text === 'Hora de trocar o tênis. "Tênis de corrida" chegou a 600 de 600 km.');
check('km das corridas contam no tenis', shoeAlerts([shoe(500, 600)], [run('2026-12-16', 0, { distanceKm: 45, shoeId: 's1' })]).length === 1);
check('milhar com ponto e limite zero ignorado', shoeAlerts([shoe(1400, 1500)], [])[0].text.includes('1.400 de 1.500') && shoeAlerts([shoe(10, 0)], []).length === 0);

check('introducao: novo usuario sem programa precisa', needsIntro(null, false) && !needsIntro(null, true));
check('introducao: feita nao volta; refazer volta mesmo com programa', !needsIntro('done', false) && needsIntro('redo', true));
check('introducao: em andamento retoma no passo salvo', (() => { const p = parseIntro(JSON.stringify({ ...INTRO_DEFAULT, step: 3, days: [1, 3, 5] })); return typeof p === 'object' && p !== null && p.step === 3 && p.days.join() === '1,3,5' && needsIntro(JSON.stringify({ step: 2 }), true); })());
check('introducao: dados ruins nao quebram', (() => { const p = parseIntro('{lixo'); return typeof p === 'object' && p !== null && p.step === 0; })() && (() => { const p = parseIntro(JSON.stringify({ step: 99 })); return typeof p === 'object' && p !== null && p.step === INTRO_STEPS - 1; })());
check('dias de corrida em ordem de semana', sortRunDays([0, 6, 3]).join() === '3,6,0' && sortRunDays([5, 1, 3]).join() === '1,3,5');

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
