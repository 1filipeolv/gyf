import { activePlan, moveItem, nextDay, planTarget, weekProgress } from '../src/utils/plan';
import { matchExercise, normalizeName, parsePlanText } from '../src/utils/planImport';
import { Exercise } from '../src/types';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

const plan = { routineIds: ['A', 'B', 'C', 'D'] };
const w = (routineId: string | undefined, date: string, h = 10) =>
  ({ routineId, date, startedAt: new Date(`${date}T${String(h).padStart(2, '0')}:00:00`).getTime() }) as never;

check('sem historico = primeiro dia', nextDay(plan, []) === 'A');
check('apos A vem B', nextDay(plan, [w('A', '2026-11-16')]) === 'B');
check('circular: apos D vem A', nextDay(plan, [w('A', '2026-11-16'), w('D', '2026-11-19')]) === 'A');
check('usa o treino mais recente', nextDay(plan, [w('B', '2026-11-18'), w('A', '2026-11-16')]) === 'C');
check('ignora treino livre e de outro plano', nextDay(plan, [w('A', '2026-11-16'), w(undefined, '2026-11-17'), w('X', '2026-11-18')]) === 'B');
check('plano vazio', nextDay({ routineIds: [] }, [w('A', '2026-11-16')]) === null);

const wk = weekProgress(plan, [w('A', '2026-11-16'), w('B', '2026-11-18'), w('A', '2026-11-09')], '2026-11-19');
check('semana: 2 de 4 (segunda a domingo)', wk.feitos === 2 && wk.meta === 4);
check('semana: dias feitos', wk.doneIds.length === 2 && wk.doneIds.includes('A') && wk.doneIds.includes('B'));
check('domingo ainda conta na mesma semana', weekProgress(plan, [w('A', '2026-11-16')], '2026-11-22').feitos === 1);
check('segunda zera', weekProgress(plan, [w('A', '2026-11-16')], '2026-11-23').feitos === 0);
check('dois treinos no mesmo dia contam 1', weekProgress(plan, [w('A', '2026-11-16', 8), w('B', '2026-11-16', 18)], '2026-11-17').feitos === 1);
check('meta cheia', weekProgress(plan, [w('A', '2026-11-16'), w('B', '2026-11-17'), w('C', '2026-11-18'), w('D', '2026-11-19')], '2026-11-20').feitos === 4);
check('treino livre nao conta', weekProgress(plan, [w(undefined, '2026-11-16')], '2026-11-17').feitos === 0);

const plans = [{ active: false, routineIds: ['A'] }, { active: true, routineIds: ['A', 'B', 'C'] }];
check('plano ativo', activePlan(plans)?.routineIds.length === 3);
check('meta do plano ativo', planTarget(plans) === 3);
check('sem plano ativo = null', planTarget([{ active: false, routineIds: ['A'] }]) === null);
check('mover item', moveItem([1, 2, 3], 0, 1).join() === '2,1,3' && moveItem([1, 2, 3], 0, -1).join() === '1,2,3');

check('normaliza acento e caixa', normalizeName('  Agachamento Búlgaro ') === 'agachamento bulgaro');

const txt = `Upper A
Supino reto 4x8-12
- Remada curvada 3x10
2. Desenvolvimento 3 x 8 a 12

Lower A:
Agachamento livre 4x6-8
Panturrilha em pé 4x15
Mesa flexora – 3x12-15`;
const days = parsePlanText(txt);
check('2 dias', days.length === 2 && days[0].name === 'Upper A' && days[1].name === 'Lower A');
check('3 exercicios no dia 1', days[0].exercises.length === 3);
check('faixa de reps', days[0].exercises[0].sets === 4 && days[0].exercises[0].repsMin === 8 && days[0].exercises[0].repsMax === 12);
check('reps fixas NxR', days[1].exercises[1].repsMin === 15 && days[1].exercises[1].repsMax === 15);
check('marcadores e espacos', days[0].exercises[1].rawName === 'Remada curvada' && days[0].exercises[2].rawName === 'Desenvolvimento' && days[0].exercises[2].repsMax === 12);
check('travessao antes do NxR', days[1].exercises[2].rawName === 'Mesa flexora' && days[1].exercises[2].sets === 3);
check('exercicio sem titulo vira Dia 1', parsePlanText('Supino 3x10')[0].name === 'Dia 1');
check('titulo sem exercicios some', parsePlanText('Dia vazio\nUpper\nSupino 3x10').length === 1);
check('reps invertidas', parsePlanText('X\nSupino 3x12-8')[0].exercises[0].repsMin === 8);

const ex = (id: string, name: string) => ({ id, name }) as Exercise;
const lib = [ex('1', 'Supino reto (barra)'), ex('2', 'Supino reto (halteres)'), ex('3', 'Agachamento livre'), ex('4', 'Rosca direta (barra)')];
check('casa nome exato sem acento/caixa', matchExercise('AGACHAMENTO LIVRE', lib).status === 'ok');
check('casa ignorando parenteses', matchExercise('rosca direta', lib).status === 'ok');
const amb = matchExercise('Supino reto', lib);
check('ambiguo lista candidatos', amb.status === 'ambiguous' && amb.candidates.length === 2);
check('nome com parenteses exato', (() => { const m = matchExercise('Supino reto (halteres)', lib); return m.status === 'ok' && m.exercise.id === '2'; })());
check('nao casou', matchExercise('Pull over', lib).status === 'none');

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
