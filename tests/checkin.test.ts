import { checkinBannerState, findCheckin, isCheckinDone, isLate, targetSunday } from '../src/utils/checkin';
import { dayNumber } from '../src/utils/date';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

check('domingo e o proprio dia', targetSunday('2026-11-22') === '2026-11-22');
check('segunda aponta o domingo anterior', targetSunday('2026-11-23') === '2026-11-22');
check('sabado aponta o domingo anterior', targetSunday('2026-11-28') === '2026-11-22');
check('virada de mes', targetSunday('2026-12-02') === '2026-11-29');

const S = '2026-11-22';
check('sem registro nao esta feito', !isCheckinDone([], S));
check('peso comum sem flag em outro dia nao conta', !isCheckinDone([{ date: '2026-11-23' }], S));
check('check-in do domingo certo', isCheckinDone([{ date: S, checkin: true, forSunday: S }], S));
check('check-in atrasado (feito na quarta) conta', isCheckinDone([{ date: '2026-11-25', checkin: true, forSunday: S }], S));
check('check-in de outro domingo nao conta', !isCheckinDone([{ date: '2026-11-25', checkin: true, forSunday: '2026-11-15' }], S));
check('legado: peso datado no domingo alvo conta', isCheckinDone([{ date: S }], S));
check('legado nao vale se ja tem forSunday de outra semana', !isCheckinDone([{ date: S, checkin: true, forSunday: '2026-11-15' }], S));
check('findCheckin devolve o registro', findCheckin([{ date: '2026-11-25', checkin: true, forSunday: S }], S)?.date === '2026-11-25');

check('atrasado = id depois do domingo', isLate('2026-11-23', S) && !isLate(S, S));

const b = checkinBannerState([], '2026-11-22', true);
check('domingo sem check-in: faixa, nao atrasada', !!b && !b.late && b.sunday === S);
const b2 = checkinBannerState([], '2026-11-24', true);
check('terca sem check-in: faixa atrasada', !!b2 && b2.late);
check('concluido: sem faixa', checkinBannerState([{ date: S, checkin: true, forSunday: S }], '2026-11-24', true) === null);
check('primeiro uso marcado', checkinBannerState([], '2026-11-24', false)?.first === true);
check('nova semana reabre a faixa', checkinBannerState([], '2026-11-29', true) !== null);

check('foto: primeira = Dia 1', dayNumber('2026-11-01', '2026-11-01') === 1);
check('foto: uma semana depois = Dia 8', dayNumber('2026-11-08', '2026-11-01') === 8);
check('foto: virada de mes', dayNumber('2026-12-01', '2026-11-01') === 31);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
