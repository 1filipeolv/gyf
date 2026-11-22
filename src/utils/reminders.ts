import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelCheckinReminder, ensureNotificationPermission, scheduleCheckinReminder, scheduleFoodReminder } from './notify';

export const FOOD_REMINDER_KEY = 'food_reminder_hour';
export const DEFAULT_FOOD_HOUR = 21;
export const CHECKIN_REMINDER_KEY = 'checkin_reminder_hour';
export const DEFAULT_CHECKIN_HOUR = 9;

export async function readFoodReminder(): Promise<number | null> {
  const v = await AsyncStorage.getItem(FOOD_REMINDER_KEY).catch(() => null);
  if (v === 'off') return null;
  const n = Number(v);
  return v && n >= 0 && n <= 23 ? n : DEFAULT_FOOD_HOUR;
}

export async function readCheckinReminder(): Promise<number | null> {
  const v = await AsyncStorage.getItem(CHECKIN_REMINDER_KEY).catch(() => null);
  if (v === 'off') return null;
  const n = Number(v);
  return v && n >= 0 && n <= 23 ? n : DEFAULT_CHECKIN_HOUR;
}

// Lembretes padrão: só os obrigatórios (check-in de domingo e kcal do dia). Os demais ficam desligados.
export async function initDefaultReminders() {
  if (!(await ensureNotificationPermission())) return;
  const c = await readCheckinReminder();
  if (c !== null) await scheduleCheckinReminder(c);
  else await cancelCheckinReminder();
  const h = await readFoodReminder();
  if (h !== null) await scheduleFoodReminder(h);
}
