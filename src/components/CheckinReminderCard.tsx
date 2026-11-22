import React, { useCallback, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Card from './Card';
import Chips from './Chips';
import Text from './Text';
import { cancelCheckinReminder, ensureNotificationPermission, scheduleCheckinReminder } from '../utils/notify';
import { CHECKIN_REMINDER_KEY, DEFAULT_CHECKIN_HOUR, readCheckinReminder } from '../utils/reminders';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

const HOURS = [7, 8, 9, 10, 18, 20].map((h) => ({ key: String(h), label: `${h}h` }));

export default function CheckinReminderCard() {
  const [hour, setHour] = useState<number | null>(DEFAULT_CHECKIN_HOUR);

  useFocusEffect(
    useCallback(() => {
      readCheckinReminder().then(setHour);
    }, [])
  );

  const toggle = async (on: boolean) => {
    if (!on) {
      setHour(null);
      await AsyncStorage.setItem(CHECKIN_REMINDER_KEY, 'off').catch(() => {});
      await cancelCheckinReminder();
      return;
    }
    if (!(await ensureNotificationPermission())) return toast.error('Permita as notificações nas configurações do aparelho');
    setHour(DEFAULT_CHECKIN_HOUR);
    await AsyncStorage.setItem(CHECKIN_REMINDER_KEY, String(DEFAULT_CHECKIN_HOUR)).catch(() => {});
    await scheduleCheckinReminder(DEFAULT_CHECKIN_HOUR);
  };

  const change = async (h: number) => {
    setHour(h);
    await AsyncStorage.setItem(CHECKIN_REMINDER_KEY, String(h)).catch(() => {});
    await scheduleCheckinReminder(h);
  };

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="label">Lembrete do check-in</Text>
          <Text variant="caption" tone="muted">
            Domingo{hour !== null ? ` às ${hour}h` : ''}. Peso e medidas da semana.
          </Text>
        </View>
        <Switch value={hour !== null} onValueChange={toggle} trackColor={{ true: colors.primary }} />
      </View>
      {hour !== null && (
        <View style={styles.chips}>
          <Chips options={HOURS} value={String(hour)} onChange={(x) => change(Number(x))} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  chips: { marginTop: spacing.md },
});
