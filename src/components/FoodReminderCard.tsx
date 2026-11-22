import React, { useCallback, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Card from './Card';
import Chips from './Chips';
import Text from './Text';
import { cancelFoodReminder, ensureNotificationPermission, scheduleFoodReminder } from '../utils/notify';
import { DEFAULT_FOOD_HOUR, FOOD_REMINDER_KEY, readFoodReminder } from '../utils/reminders';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

const HOURS = [20, 21, 22, 23].map((h) => ({ key: String(h), label: `${h}h` }));

export default function FoodReminderCard() {
  const [hour, setHour] = useState<number | null>(DEFAULT_FOOD_HOUR);

  useFocusEffect(
    useCallback(() => {
      readFoodReminder().then(setHour);
    }, [])
  );

  const toggle = async (on: boolean) => {
    if (!on) {
      setHour(null);
      await AsyncStorage.setItem(FOOD_REMINDER_KEY, 'off').catch(() => {});
      await cancelFoodReminder();
      return;
    }
    if (!(await ensureNotificationPermission())) return toast.error('Permita as notificações nas configurações do aparelho');
    setHour(DEFAULT_FOOD_HOUR);
    await AsyncStorage.setItem(FOOD_REMINDER_KEY, String(DEFAULT_FOOD_HOUR)).catch(() => {});
    await scheduleFoodReminder(DEFAULT_FOOD_HOUR);
  };

  const change = async (h: number) => {
    setHour(h);
    await AsyncStorage.setItem(FOOD_REMINDER_KEY, String(h)).catch(() => {});
    await scheduleFoodReminder(h);
  };

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="label">Lembrete da noite</Text>
          <Text variant="caption" tone="muted">
            Um aviso por dia para lançar as calorias.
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
