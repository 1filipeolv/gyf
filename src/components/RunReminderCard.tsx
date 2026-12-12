import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import Card from './Card';
import Chips from './Chips';
import Text from './Text';
import { useAuth } from '../contexts/AuthContext';
import { getProfile } from '../services/db';
import { DEFAULT_RUN_HOUR, readRunReminder, readShoeAlert, saveRunReminder, saveShoeAlert } from '../utils/runPrefs';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

const HOURS = [6, 7, 8, 12, 18, 19].map((h) => ({ key: String(h), label: `${h}h` }));
const NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function RunReminderCard() {
  const { user } = useAuth();
  const [hour, setHour] = useState<number | null>(null);
  const [days, setDays] = useState<number[] | undefined>();
  const [shoe, setShoe] = useState(true);

  useEffect(() => {
    readRunReminder().then(setHour);
    readShoeAlert().then(setShoe);
    if (user) getProfile(user.uid).then((p) => setDays(p?.runDays)).catch(() => {});
  }, [user]);

  const apply = async (h: number | null) => {
    const ok = await saveRunReminder(h, days);
    if (!ok) {
      toast.error('Permita as notificações nas configurações do aparelho');
      return;
    }
    setHour(h);
  };

  const shown = days && days.length === 3 ? days : [3, 6, 0];

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="label">Lembrete de corrida</Text>
          <Text variant="caption" tone="muted">
            {shown.map((d) => NAMES[d]).join(', ')}
            {hour !== null ? ` às ${hour}h` : ''}
          </Text>
        </View>
        <Switch value={hour !== null} onValueChange={(on) => apply(on ? DEFAULT_RUN_HOUR : null)} trackColor={{ true: colors.primary }} />
      </View>
      {hour !== null && (
        <View style={styles.chips}>
          <Chips options={HOURS} value={String(hour)} onChange={(k) => apply(Number(k))} />
        </View>
      )}
      <View style={[styles.row, styles.second]}>
        <View style={styles.flex}>
          <Text variant="label">Aviso de troca do tênis</Text>
          <Text variant="caption" tone="muted">
            Perto do limite de km que você definiu
          </Text>
        </View>
        <Switch
          value={shoe}
          onValueChange={(on) => {
            setShoe(on);
            saveShoeAlert(on);
          }}
          trackColor={{ true: colors.primary }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  second: { marginTop: spacing.sm },
  flex: { flex: 1 },
  chips: { marginTop: spacing.sm },
});
