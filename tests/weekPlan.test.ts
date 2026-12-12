import { buildWeekPlan, isLegDay, RoutineLite } from '../src/utils/weekPlan';
import { programState } from '../src/utils/running';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

const ex = (m: string) => ({ primaryMuscle: m }) as never;
const legs = [ex('quadriceps'), ex('hamstrings'), ex('calves')];
const upper = [ex('chest'), ex('back'), ex('shoulders')];
const R = (id: string, name: string, exercises: unknown[], weekdays?: number[]): RoutineLite => ({ id, name, exercises: exercises as never, weekdays });
const routines = [R('a', 'Lower A', legs), R('b', 'Upper A', upper), R('c', 'Lower B', legs), R('d', 'Upper B', upper)];
const ids = ['a', 'b', 'c', 'd'];
const start = '2026-12-14';
const today = '2026-12-16';
const state = programState([], start, today);
let seq = 0;
const run = (date: string, over: Record<string, unknown> = {}) => ({ id: `r${seq++}`, createdAt: seq, updatedAt: seq, date, durationSec: 1500, distanceKm: 2.5, rpe: 4, shinPain: 0, ...over }) as never;
const wk = (date: string, name = 'x', exercises: unknown[] = upper) => ({ date, name, exercises: exercises as never });
const ids2 = (w: { warnings: { id: string }[] }) => w.warnings.map((x) => x.id).join();

check('perna por nome ou musculo', isLegDay([], 'Lower A') && isLegDay(legs) && !isLegDay(upper) && !isLegDay([]) && isLegDay(upper, 'Treino de pernas'));

const w = buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: [], state });
check('7 dias de segunda a domingo', w.days.length === 7 && w.monday === '2026-12-14' && w.days[0].weekday === 1 && w.days[6].weekday === 0);
check('musculacao em seg, ter, qui, sex (dias livres)', w.days.map((d) => d.gym?.name ?? '-').join() === 'Lower A,Upper A,-,Lower B,Upper B,-,-');
check('corrida em qua, sab, dom com a sessao 1, 2, 3', w.days.map((d) => d.run?.session?.index ?? 0).join() === '0,0,1,0,0,2,3' && w.days[2].isToday);
check('perna marcada como perna', w.days[0].gym?.legs === true && w.days[1].gym?.legs === false && w.days[3].gym?.legs === true);
check('semana-modelo: so o aviso de 7 dias, e como informacao', ids2(w) === 'noRest' && w.warnings[0].kind === 'info');

const noState = buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: [], state: programState([], undefined, today) });
check('programa nao iniciado: sem corrida planejada', noState.days.every((d) => d.run === null) && ids2(noState) === '');

const tuesdayLegs = [R('a', 'Lower A', legs, [2]), R('b', 'Upper A', upper, [1]), R('c', 'Lower B', legs, [4]), R('d', 'Upper B', upper, [5])];
const w2 = buildWeekPlan({ today, routines: tuesdayLegs, routineIds: ids, workouts: [], runs: [], state });
check('perna na terca + corrida na quarta: aviso', w2.warnings.some((x) => x.id === 'legBeforeRun' && x.text === 'Perna na terça e corrida na quarta. As pernas podem estar pesadas: vá mais devagar ou troque por caminhada.'));
check('perna na quinta e corrida na sexta nao existe, sabado vem depois de sexta superior: sem aviso extra', w2.warnings.filter((x) => x.id === 'legBeforeRun').length === 1);

const w3 = buildWeekPlan({ today, routines, routineIds: ids, workouts: [wk('2026-12-15', 'Perna extra', legs)], runs: [], state });
check('treino feito de perna na vespera conta, mesmo fora do plano', w3.days[1].gym?.done === true && w3.days[1].gym?.legs === true && w3.warnings.some((x) => x.id === 'legBeforeRun'));

const w4 = buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: [run('2026-12-16')], state: programState([run('2026-12-16')], start, today) });
check('corrida feita no dia nao gera aviso de perna', w4.days[2].run?.done === true && w4.days[2].run?.km === 2.5);

const restWeek = [R('a', 'Lower A', legs, [1]), R('b', 'Upper A', upper, [2]), R('c', 'Lower B', legs, [4])];
const w5 = buildWeekPlan({ today, routines: restWeek, routineIds: ['a', 'b', 'c'], workouts: [], runs: [], state });
check('com um dia de descanso nao avisa 7 dias', !ids2(w5).includes('noRest') && w5.days[4].gym === null && w5.days[4].run === null);

const hi = [run('2026-12-10', { rpe: 7 }), run('2026-12-12', { rpe: 6 }), run('2026-12-15', { rpe: 8 })];
check('3 corridas seguidas com esforco >= 6', ids2(buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: hi, state })).includes('highEffort'));
check('esforco 5 no meio nao avisa', !ids2(buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: [hi[0], run('2026-12-12', { rpe: 5 }), hi[2]], state })).includes('highEffort'));
check('duas corridas nao bastam', !ids2(buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: hi.slice(0, 2), state })).includes('highEffort'));

const shin = [run('2026-12-09', { shinPain: 3 }), run('2026-12-15', { shinPain: 4 })];
check('dor 3-4 em duas semanas seguidas', ids2(buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: shin, state })).includes('shin'));
check('dor 3 so numa semana nao avisa', !ids2(buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: [shin[1]], state })).includes('shin'));
const stop = buildWeekPlan({ today, routines, routineIds: ids, workouts: [], runs: [run('2026-12-15', { shinPain: 6 })], state });
check('dor forte: aviso de parar vem primeiro', stop.warnings[0].id === 'stop' && stop.warnings[0].text.includes('fisioterapeuta ou médico'));

const prevWeek = Array.from({ length: 7 }, (_, i) => wk(`2026-12-${String(7 + i).padStart(2, '0')}`));
const w6 = buildWeekPlan({ today: '2026-12-14', routines: [], routineIds: [], workouts: prevWeek.slice(0, 6), runs: [], state: programState([], undefined, '2026-12-14') });
check('sequencia da semana passada nao reaparece sem dia ativo hoje', !ids2(w6).includes('noRest'));
const w7 = buildWeekPlan({ today: '2026-12-14', routines: [R('a', 'A', upper, [1])], routineIds: ['a'], workouts: prevWeek, runs: [], state: programState([], undefined, '2026-12-14') });
check('7 dias seguidos incluindo hoje avisa', ids2(w7).includes('noRest'));

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
