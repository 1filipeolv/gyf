import { ageFromBirth, bmrMifflin, buildTargets, computeTargets, coveredSteps, dailyDeficit, deficitTarget, effortMet, uncertaintyBand, workoutKcal } from '../src/utils/energy';
import { autoTargets, dayEnergy, learnedTdee, tdeeSeries, weekSummary } from '../src/utils/balance';
import { addDays } from '../src/utils/date';
import { foodDay, periodBalance, weekStartKey } from '../src/utils/foodStatus';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

check('bmr homem 80kg 180cm 30a = 1780', bmrMifflin('male', 30, 180, 80) === 1780);
check('bmr mulher 60kg 165cm 28a = 1330', bmrMifflin('female', 28, 165, 60) === 1330);
check('idade', ageFromBirth('1996-11-20', new Date(2026, 10, 19)) === 29 && ageFromBirth('1996-11-19', new Date(2026, 10, 19)) === 30);
check('passos cobertos', coveredSteps('walk', 30, 3) === 3936 && coveredSteps('run', 30) === 4800 && coveredSteps('bike', 30) === 0);
check('faixa', uncertaintyBand(2000, 2000) === 500);

const t = computeTargets('fat_loss', 2500, 80, 1780);
check('meta cutting kcal 2000', t.kcal === 2000 && t.proteinG === 176 && t.fatG === 64 && !t.flooredToBmr);
check('meta carbo >= 0', t.carbG === Math.round((2000 - 4 * 176 - 9 * 64) / 4));
check('meta piso TMB', computeTargets('fat_loss', 1800, 80, 1780).kcal === 1780);
check('meta bulk +10%', computeTargets('hypertrophy', 2500, 80, 1780).kcal === 2750);

const today = '2026-11-19';
const profile = { uid: 'u', name: 'a', email: '', sex: 'male', birthDate: '1996-01-01', heightCm: 180, goal: 'hypertrophy', experience: 'beginner', weightUnit: 'kg', restTimerDefaultSec: 90, createdAt: 0, updatedAt: 0 } as never;
const mk = (n: number, f: (i: number) => object) => Array.from({ length: n }, (_, i) => ({ id: addDays(today, -(n - 1 - i)), date: addDays(today, -(n - 1 - i)), createdAt: 0, updatedAt: 0, ...f(i) }));
const weights = mk(28, (i) => ({ weightKg: 80 - i * (0.5 / 7) })) as never[];
const logs = mk(28, () => ({ kcal: 2000 })) as never[];
const r = learnedTdee(weights, logs, today);
check('tdee ok com dados', r.ok);
if (r.ok) {
  const slope = r.value.slopeKgPerWeek;
  check('tdee = ingestao - slope*1100', near(r.value.tdee, 2000 - (slope / 7) * 7700, 8) && near(slope, -0.5, 0.05) && near(r.value.tdee, 2550, 40));
  check('confianca alta', r.value.confidence === 'high');
}
check('esconde sem alimentacao', !learnedTdee(weights, (logs as never[]).slice(0, 10), today).ok);
check('esconde sem pesagem', !learnedTdee((weights as never[]).slice(0, 5), logs, today).ok);
check('serie 8 semanas ate 1 ponto', tdeeSeries(weights, logs, today, 1).length === 1);

const inp = { profile, weights, workouts: [{ date: today, durationSec: 3600 }] as never[], activities: [{ date: today, type: 'walk', durationMin: 30, distanceKm: 3, kcal: 150 }] as never[], dailyLogs: [{ date: today, steps: 8000, kcal: 2500 }] as never[] };
const e = dayEnergy(today, inp);
check('dia calculado', !!e && e.workout > 0 && e.activity === 150 && e.stepsCounted === 8000 - 3936 && e.balance === 2500 - e.total);
check('sem perfil = null', dayEnergy(today, { ...inp, profile: null }) === null);

check('MET por esforco', effortMet() === 5 && effortMet('near_limit') === 5 && effortMet('at_limit') === 6);
check('treino 60min 80kg esforco 1 = 400', workoutKcal(3600, 80, effortMet('near_limit')) === 400);
check('treino 60min 80kg esforco 2 = 480', workoutKcal(3600, 80, effortMet('at_limit')) === 480);
check('treino sobe com a duracao', workoutKcal(5400, 80, 5) === 600 && workoutKcal(1800, 80, 5) === 200);
check('deficit 0,5 kg/sem = 550', dailyDeficit(0.5) === 550 && dailyDeficit(0.25) === 275 && dailyDeficit(0.75) === 825);
const dp = deficitTarget(2500, 1780, 0.5);
check('meta = gasto - deficit', dp.deficit === 550 && dp.kcal === 1950 && !dp.capped && !dp.belowBmr);
const dc = deficitTarget(2000, 1780, 0.75);
check('trava 25%', dc.deficit === 500 && dc.capped && dc.kcal === 1500);
check('alerta abaixo da TMB', dc.belowBmr && !deficitTarget(3000, 1780, 0.5).belowBmr);
const bt = buildTargets('fat_loss', 2500, 80, 1780, 0.5);
check('fat_loss usa ritmo', bt.kcal === 1950 && !!bt.plan && bt.carbG === Math.round((1950 - 4 * 176 - 9 * bt.fatG) / 4));
check('fat_loss nao trava na TMB', buildTargets('fat_loss', 2000, 80, 1780, 0.75).kcal === 1500);
check('outros objetivos mantem regra', buildTargets('hypertrophy', 2500, 80, 1780, 0.5).kcal === 2750 && buildTargets('hypertrophy', 2500, 80, 1780, 0.5).plan === null);

const fd = (kcal: number | undefined, d = today, at?: number) => foodDay(kcal ? ({ date: d, kcal, foodLoggedAt: at } as never) : undefined, d, 2000);
check('status pendente', fd(undefined).status === 'pending');
check('status ok ate +5%', fd(2100).status === 'ok' && fd(2101).status === 'over');
check('atrasado', fd(1900, '2026-11-17', new Date(2026, 10, 18, 9).getTime()).late && !fd(1900, today, new Date(2026, 10, 19, 9).getTime()).late);
check('semana comeca segunda', weekStartKey('2026-11-19') === '2026-11-16' && weekStartKey('2026-11-22') === '2026-11-16');
const pb = periodBalance([{ date: '2026-11-17', kcal: 2300 }, { date: '2026-11-18', kcal: 1800 }] as never[], '2026-11-16', '2026-11-19', 2000, '2026-11-19');
check('saldo da semana', pb.saldo === 100 && pb.excess === 300 && pb.logged === 2 && pb.pendingPast === 1);

const profLoss = { ...(profile as object), goal: 'fat_loss', weeklyLossKg: 0.5, effortLevel: 'at_limit' } as never;
const inpLoss = { ...inp, profile: profLoss };
const eLoss = dayEnergy(today, inpLoss);
check('esforco muda o gasto do treino', !!eLoss && !!e && eLoss.workout === Math.round(6 * eLoss.weightKg) && e.workout === Math.round(5 * e.weightKg));
const at = autoTargets(inpLoss, today);
check('meta automatica = base - deficit', !!at && at.kcal < 3000 && at.kcal > 1000);
const wInp = {
  profile,
  weights,
  workouts: [{ date: today, durationSec: 3600 }, { date: addDays(today, -2), durationSec: 1800 }] as never[],
  activities: [] as never[],
  dailyLogs: mk(7, () => ({ steps: 8000, kcal: 1800 })) as never[],
};
const ws = weekSummary(today, wInp);
check('semana: horas, passos, deficit real', near(ws.workoutHours, 1.5, 0.001) && ws.stepsAvg === 8000 && ws.intakeAvg === 1800 && ws.intakeDays === 7 && ws.deficitReal !== null && ws.deficitReal > 0);
check('semana: ritmo previsto negativo', ws.predictedKgWeek !== null && ws.predictedKgWeek < 0);
check('semana sem 3 dias de comida = sem deficit', weekSummary(today, { ...wInp, dailyLogs: (wInp.dailyLogs as never[]).slice(0, 2) }).deficitReal === null);

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');
