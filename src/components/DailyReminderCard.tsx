import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Card from './Card';
import Chips from './Chips';
import Text from './Text';
import { cancelDailyReminder, ensureNotificationPermission, scheduleDailyReminder } from '../utils/notify';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

const KEY = 'daily_reminder_hour';
const HOURS = [19, 20, 21, 22].map((h) => ({ key: String(h), label: `${h}h` }));

export default function DailyReminderCard() {
  const [hour, setHour] = useState<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v && setHour(Number(v)))
      .catch(() => {});
  }, []);

  const toggle = async (on: boolean) => {
    if (!on) {
      setHour(null);
      await AsyncStorage.removeItem(KEY).catch(() => {});
      await cancelDailyReminder();
      return;
    }
    if (!(await ensureNotificationPermission())) {
      toast.error('Permita as notificações nas configurações do aparelho');
      return;
    }
    setHour(21);
    await AsyncStorage.setItem(KEY, '21').catch(() => {});
    await scheduleDailyReminder(21);
  };

  const change = async (h: number) => {
    setHour(h);
    await AsyncStorage.setItem(KEY, String(h)).catch(() => {});
    await scheduleDailyReminder(h);
  };

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="label">Lembrar de anotar passos e sono</Text>
          <Text variant="caption" tone="muted">
            Notificação todo dia no horário escolhido.
          </Text>
        </View>
        <Switch value={hour !== null} onValueChange={toggle} trackColor={{ true: colors.primary }} />
      </View>
      {hour !== null && (
        <View style={styles.chips}>
          <Chips options={HOURS} value={String(hour)} onChange={(k) => change(Number(k))} />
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
