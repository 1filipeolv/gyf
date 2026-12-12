import {
  canConfirmReset,
  chunk,
  clampStep,
  defaultStartDate,
  freshProfile,
  keysToWipe,
  maskDateBR,
  ONBOARDING_STEPS,
  parseDateBR,
  photoStepOk,
  planOk,
  programState,
  RESET_COLLECTIONS,
  startBannerText,
  validateAbout,
  validateGoal,
  validateMeasures,
  validateSteps,
} from '../src/utils/onboarding';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};

const today = '2026-11-23';

check('apagar: so APAGAR confirma', canConfirmReset('APAGAR') && canConfirmReset(' APAGAR ') && !canConfirmReset('apagar') && !canConfirmReset('APAG') && !canConfirmReset(''));
check('colecoes do reset cobrem plans e fotos', ['plans', 'progressPhotos', 'workouts', 'bodyWeights', 'measurements', 'dailyLogs', 'analyses', 'activities', 'attendance', 'routines', 'exercises', 'runs', 'shoes'].every((c) => (RESET_COLLECTIONS as readonly string[]).includes(c)) && RESET_COLLECTIONS.length === 13);
const keys = ['active_workout', 'tutorial_seen_workout', 'checkin_reminder_hour', 'energy_targets', 'daily_reminder_hour', 'firebase:authUser:abc:[DEFAULT]'];
check('chaves: apaga tudo menos login', keysToWipe(keys).length === 5 && !keysToWipe(keys).some((k) => k.startsWith('firebase:')));
check('lotes de 500', chunk(Array.from({ length: 1201 }, (_, i) => i), 500).map((c) => c.length).join() === '500,500,201' && chunk([], 500).length === 0);
const fp = freshProfile('u1', 'Ana', 'a@b.com', 5);
check('perfil novo mantem conta e volta ao onboarding', fp.uid === 'u1' && fp.email === 'a@b.com' && fp.onboardingDone === false && fp.onboardingStep === 0 && !('startDate' in fp));

check('passos do fluxo: 9', ONBOARDING_STEPS.length === 9 && ONBOARDING_STEPS[0] === 'welcome' && ONBOARDING_STEPS[8] === 'summary');
check('retomada: passo invalido volta ao 0', clampStep(undefined) === 0 && clampStep(3) === 3 && clampStep(99) === 0 && clampStep(-1) === 0);

check('data BR: mascara', maskDateBR('12051996') === '12/05/1996' && maskDateBR('1205') === '12/05' && maskDateBR('1') === '1');
check('data BR: valida', parseDateBR('12/05/1996') === '1996-05-12' && parseDateBR('31/02/2000') === null && parseDateBR('12/05/96') === null);

const about = { name: 'Filipe', sex: 'male' as const, birthDate: '12/05/1996', heightCm: '180' };
check('sobre voce: ok', validateAbout(about, today) === null);
check('sobre voce: obrigatorios', !!validateAbout({ ...about, name: ' ' }, today) && !!validateAbout({ ...about, sex: undefined }, today) && !!validateAbout({ ...about, birthDate: '' }, today) && !!validateAbout({ ...about, heightCm: '' }, today));
check('sobre voce: limites', !!validateAbout({ ...about, heightCm: '90' }, today) && !!validateAbout({ ...about, birthDate: '01/01/2020' }, today) && validateAbout({ ...about, heightCm: '180,5' }, today) === null);

const goal = { goal: 'fat_loss' as const, weightKg: '92', targetKg: '79', lossKg: 0.5, effort: 'near_limit', startDate: '2026-11-24' };
check('objetivo: ok', validateGoal(goal, today) === null);
check('objetivo: perder exige meta menor', !!validateGoal({ ...goal, targetKg: '95' }, today));
check('objetivo: ritmo so vale em perda', !!validateGoal({ ...goal, lossKg: 0.6 }, today) && validateGoal({ ...goal, goal: 'hypertrophy', targetKg: '95', lossKg: undefined }, today) === null);
check('objetivo: inicio nao pode ser passado', !!validateGoal({ ...goal, startDate: '2026-11-22' }, today) && validateGoal({ ...goal, startDate: today }, today) === null);
check('objetivo: pesos e esforco obrigatorios', !!validateGoal({ ...goal, weightKg: '' }, today) && !!validateGoal({ ...goal, effort: undefined }, today) && !!validateGoal({ ...goal, goal: undefined }, today));
check('inicio padrao = amanha', defaultStartDate(today) === '2026-11-24' && defaultStartDate('2026-12-31') === '2027-01-01');

check('medidas: homem pescoco e cintura', validateMeasures({ sex: 'male', neck: '38', waist: '100', hips: '' }) === null && !!validateMeasures({ sex: 'male', neck: '', waist: '100', hips: '' }) && !!validateMeasures({ sex: 'male', neck: '38', waist: '', hips: '' }));
check('medidas: mulher exige quadril', !!validateMeasures({ sex: 'female', neck: '32', waist: '75', hips: '' }) && validateMeasures({ sex: 'female', neck: '32', waist: '75', hips: '98' }) === null);
check('medidas: cintura maior que pescoco e limites', !!validateMeasures({ sex: 'male', neck: '90', waist: '80', hips: '' }) && !!validateMeasures({ sex: 'male', neck: '38', waist: '100', hips: '', others: { chest: '2' } }) && validateMeasures({ sex: 'male', neck: '38', waist: '100', hips: '', others: { chest: '' } }) === null);
check('passos: meta valida', validateSteps('8000') === null && !!validateSteps('500') && !!validateSteps('abc'));

check('plano: minimo 1 dia', planOk([{ routineIds: ['a'] }]) && !planOk([{ routineIds: [] }]) && !planOk([]));
check('foto: obrigatoria, so adia com camera negada', photoStepOk(true, false, false) && !photoStepOk(false, false, true) && !photoStepOk(false, true, false) && photoStepOk(false, true, true));

check('programa: amanha', programState('2026-11-24', today)?.state === 'future' && programState('2026-11-24', today)?.daysUntil === 1);
check('programa: dia 1 e semanas', programState(today, today)?.day === 1 && programState('2026-11-16', today)?.day === 8 && programState('2026-11-16', today)?.week === 2 && programState('2026-11-17', today)?.week === 1);
check('faixa: so antes do inicio', startBannerText('2026-11-24', today)?.includes('amanhã') === true && startBannerText('2026-11-30', today)?.includes('7 dias') === true && startBannerText(today, today) === null && programState(undefined, today) === null);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
