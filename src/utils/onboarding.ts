import { Goal, Sex } from '../types';
import { LOSS_RATES } from '../constants/effort';
import { addDays, fromDateKey, toDateKey } from './date';

export const RESET_COLLECTIONS = [
  'exercises',
  'routines',
  'plans',
  'workouts',
  'bodyWeights',
  'measurements',
  'progressPhotos',
  'analyses',
  'attendance',
  'activities',
  'dailyLogs',
  'runs',
  'shoes',
] as const;

export const KEEP_KEY_PREFIXES = ['firebase:'];

export const keysToWipe = (all: readonly string[]) => all.filter((k) => !KEEP_KEY_PREFIXES.some((p) => k.startsWith(p)));

export const chunk = <T,>(list: readonly T[], size = 500): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

export const CONFIRM_WORD = 'APAGAR';
export const canConfirmReset = (text: string) => text.trim() === CONFIRM_WORD;

export const freshProfile = (uid: string, name: string, email: string, now: number) => ({
  uid,
  name,
  email,
  goal: 'hypertrophy' as Goal,
  experience: 'beginner',
  weightUnit: 'kg',
  restTimerDefaultSec: 90,
  onboardingDone: false,
  onboardingStep: 0,
  createdAt: now,
  updatedAt: now,
});

export const ONBOARDING_STEPS = ['welcome', 'about', 'goal', 'measures', 'photo', 'plan', 'food', 'steps', 'summary'] as const;
export const REQUIRED_STEPS = new Set(['about', 'goal', 'measures', 'photo', 'plan']);

export const clampStep = (n: unknown) => (typeof n === 'number' && n >= 0 && n < ONBOARDING_STEPS.length ? Math.floor(n) : 0);

export const maskDateBR = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 8);
  return d.length <= 2 ? d : d.length <= 4 ? `${d.slice(0, 2)}/${d.slice(2)}` : `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

export function parseDateBR(t: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export const formatKeyBR = (k: string) => `${k.slice(8)}/${k.slice(5, 7)}/${k.slice(0, 4)}`;

const num = (t: string | number | undefined) => {
  const v = typeof t === 'number' ? t : Number(String(t ?? '').replace(',', '.'));
  return Number.isFinite(v) ? v : NaN;
};
export const parseNumber = num;
const inRange = (v: number, a: number, b: number) => v >= a && v <= b;

export const ageOn = (birthKey: string, today: string) => {
  const b = fromDateKey(birthKey);
  const t = fromDateKey(today);
  let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a;
};

export function validateAbout(i: { name: string; sex?: Sex; birthDate: string; heightCm: string }, today = toDateKey()): string | null {
  if (i.name.trim().length < 2) return 'Informe o seu nome.';
  if (!i.sex) return 'Escolha o sexo.';
  const key = parseDateBR(i.birthDate);
  if (!key) return 'Informe a data de nascimento no formato DD/MM/AAAA.';
  if (!inRange(ageOn(key, today), 14, 100)) return 'A idade precisa estar entre 14 e 100 anos.';
  if (!inRange(num(i.heightCm), 120, 230)) return 'A altura precisa estar entre 120 e 230 cm.';
  return null;
}

export const FAT_LOSS_RATES = LOSS_RATES;

export function validateGoal(
  i: { goal?: Goal; weightKg: string; targetKg: string; lossKg?: number; effort?: string; startDate: string },
  today = toDateKey()
): string | null {
  if (!i.goal) return 'Escolha o seu objetivo.';
  const w = num(i.weightKg);
  const t = num(i.targetKg);
  if (!inRange(w, 30, 300)) return 'O peso atual precisa estar entre 30 e 300 kg.';
  if (!inRange(t, 30, 300)) return 'O peso meta precisa estar entre 30 e 300 kg.';
  if (i.goal === 'fat_loss' && t >= w) return 'Para perder gordura, o peso meta precisa ser menor que o atual.';
  if (i.goal === 'fat_loss' && !(i.lossKg && FAT_LOSS_RATES.includes(i.lossKg))) return 'Escolha o ritmo de perda por semana.';
  if (!i.effort) return 'Escolha o esforço do treino.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.startDate)) return 'Informe uma data de início válida.';
  if (i.startDate < today) return 'A data de início não pode ser no passado.';
  return null;
}

export function validateMeasures(i: { sex?: Sex; neck: string; waist: string; hips: string; others?: Record<string, string> }): string | null {
  const neck = num(i.neck);
  const waist = num(i.waist);
  if (!inRange(neck, 20, 80)) return 'Informe o pescoço em cm (20 a 80).';
  if (!inRange(waist, 40, 250)) return 'Informe a cintura em cm (40 a 250).';
  if (waist <= neck) return 'A cintura precisa ser maior que o pescoço. Confira as medidas.';
  if (i.sex === 'female' && !inRange(num(i.hips), 50, 250)) return 'Informe o quadril em cm (50 a 250).';
  for (const [k, v] of Object.entries(i.others ?? {})) if (v.trim() && !inRange(num(v), 5, 300)) return `Confira a medida "${k}" (5 a 300 cm).`;
  return null;
}

export function validateSteps(goal: string): string | null {
  return inRange(num(goal), 1000, 100000) ? null : 'A meta de passos precisa estar entre 1.000 e 100.000.';
}

export const planOk = (plans: { routineIds: string[] }[]) => plans.some((p) => p.routineIds.length >= 1);

export const photoStepOk = (hasFront: boolean, cameraDenied: boolean, later: boolean) => hasFront || (cameraDenied && later);

export type StartState = { state: 'future' | 'today' | 'running'; daysUntil: number; day: number; week: number };

export function programState(startDate: string | undefined, today: string): StartState | null {
  if (!startDate) return null;
  const diff = Math.round((fromDateKey(startDate).getTime() - fromDateKey(today).getTime()) / 86400000);
  if (diff > 0) return { state: 'future', daysUntil: diff, day: 0, week: 0 };
  const day = -diff + 1;
  return { state: day === 1 ? 'today' : 'running', daysUntil: 0, day, week: Math.floor((day - 1) / 7) + 1 };
}

export const startBannerText = (startDate: string, today: string): string | null => {
  const s = programState(startDate, today);
  if (!s || s.state !== 'future') return null;
  return s.daysUntil === 1 ? 'Seu programa começa amanhã. Você já pode preencher tudo normalmente.' : `Seu programa começa em ${s.daysUntil} dias (${formatKeyBR(startDate).slice(0, 5)}). Você já pode preencher tudo normalmente.`;
};

export const defaultStartDate = (today = toDateKey()) => addDays(today, 1);
