import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelRunReminders, ensureNotificationPermission, scheduleRunReminders } from './notify';
import { normalizeRunDays } from './running';

export const RUN_REMINDER_KEY = 'run_reminder_hour';
export const SHOE_ALERT_KEY = 'shoe_alert';
export const DEFAULT_RUN_HOUR = 7;
export const tipKey = (week: number) => `run_tip_read_${week}`;

export async function readRunReminder(): Promise<number | null> {
  const v = await AsyncStorage.getItem(RUN_REMINDER_KEY).catch(() => null);
  if (v === null || v === 'off') return null;
  const n = Number(v);
  return n >= 0 && n <= 23 ? n : DEFAULT_RUN_HOUR;
}

export async function saveRunReminder(hour: number | null, runDays?: number[]): Promise<boolean> {
  if (hour === null) {
    await AsyncStorage.setItem(RUN_REMINDER_KEY, 'off').catch(() => {});
    await cancelRunReminders();
    return true;
  }
  if (!(await ensureNotificationPermission())) return false;
  await AsyncStorage.setItem(RUN_REMINDER_KEY, String(hour)).catch(() => {});
  await scheduleRunReminders(normalizeRunDays(runDays), hour);
  return true;
}

export const readShoeAlert = async (): Promise<boolean> => (await AsyncStorage.getItem(SHOE_ALERT_KEY).catch(() => null)) !== 'off';

export const saveShoeAlert = (on: boolean) => AsyncStorage.setItem(SHOE_ALERT_KEY, on ? 'on' : 'off').catch(() => {});

export const readTipRead = async (week: number): Promise<boolean> => (await AsyncStorage.getItem(tipKey(week)).catch(() => null)) === '1';

export const markTipRead = (week: number) => AsyncStorage.setItem(tipKey(week), '1').catch(() => {});
