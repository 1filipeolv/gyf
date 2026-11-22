import { FOOD_BADGE_LABEL, foodBadge, foodDay, monthStartKey, nextLoggedAt, OVER_TOLERANCE, periodBalance, weekStartKey } from '../src/utils/foodStatus';
import { DailyLog } from '../src/types';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

const at = (date: string, h: number) => new Date(`${date}T${String(h).padStart(2, '0')}:00:00`).getTime();
const log = (date: string, kcal?: number, loggedDate?: string): DailyLog =>
  ({ id: date, date, ...(kcal !== undefined ? { kcal } : {}), ...(loggedDate ? { foodLoggedAt: at(loggedDate, 21) } : {}) }) as DailyLog;

const TARGET = 2000;
const day = '2026-11-18';

check('tolerancia 5%', OVER_TOLERANCE === 0.05);
check('pendente sem kcal', foodBadge(foodDay(undefined, day, TARGET)) === 'pending');
check('pendente com registro sem kcal', foodBadge(foodDay(log(day), day, TARGET)) === 'pending');
check('em dia: lancado no proprio dia', foodBadge(foodDay(log(day, 1900, day), day, TARGET)) === 'ok');
check('atrasado: lancado depois do dia', foodBadge(foodDay(log(day, 1900, '2026-11-19'), day, TARGET)) === 'late');
check('acima so passa de meta x 1,05', foodBadge(foodDay(log(day, 2100, day), day, TARGET)) === 'ok' && foodBadge(foodDay(log(day, 2101, day), day, TARGET)) === 'over');
check('acima vence atrasado', foodBadge(foodDay(log(day, 2500, '2026-11-19'), day, TARGET)) === 'over');
check('acima ainda marca atraso', foodDay(log(day, 2500, '2026-11-19'), day, TARGET).late === true);
check('sem meta nunca fica acima', foodBadge(foodDay(log(day, 9000, day), day, null)) === 'ok');
check('saldo do dia = kcal - meta', foodDay(log(day, 2300, day), day, TARGET).delta === 300);
check('sem meta sem saldo', foodDay(log(day, 2300, day), day, null).delta === null);
check('rotulos', FOOD_BADGE_LABEL.pending === 'Pendente' && FOOD_BADGE_LABEL.late === 'Atrasado');

const logs = [log('2026-11-16', 2300, '2026-11-16'), log('2026-11-17', 1800, '2026-11-17'), log('2026-11-19', 2400, '2026-11-20')];
const wk = periodBalance(logs, '2026-11-16', '2026-11-22', TARGET, '2026-11-21');
check('semana: 3 dias lancados', wk.logged === 3);
check('semana: saldo soma so dias lancados', wk.saldo === 300 - 200 + 400);
check('semana: dias acima', wk.overDays === 2);
check('semana: excesso', wk.excess === 700);
check('semana: pendente passado fora do saldo', wk.pendingPast === 2);
check('dia futuro nao e pendente', periodBalance([], '2026-11-22', '2026-11-22', TARGET, '2026-11-21').pendingPast === 0);
check('hoje sem registro nao e pendente passado', periodBalance([], '2026-11-21', '2026-11-21', TARGET, '2026-11-21').pendingPast === 0);
check('semana comeca na segunda', weekStartKey('2026-11-22') === '2026-11-16' && weekStartKey('2026-11-16') === '2026-11-16');
check('inicio do mes', monthStartKey('2026-11-22') === '2026-11-01');

const first = at('2026-11-18', 21);
check('mesma kcal mantem o horario original', nextLoggedAt({ kcal: 1900, foodLoggedAt: first }, 1900, first + 9e7) === first);
check('kcal alterada atualiza o horario', nextLoggedAt({ kcal: 1900, foodLoggedAt: first }, 2000, first + 9e7) === first + 9e7);
check('sem registro anterior usa agora', nextLoggedAt(undefined, 1900, first) === first);
check('registro sem horario usa agora', nextLoggedAt({ kcal: 1900 }, 1900, first) === first);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
