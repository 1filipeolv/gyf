import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ActivityFormModal from './ActivityFormModal';
import Card from './Card';
import Text from './Text';
import { useAuth } from '../contexts/AuthContext';
import { ACTIVITY_ICONS, ACTIVITY_LABELS } from '../constants/activities';
import { listActivitiesRange, removeActivity } from '../services/activities';
import { getLatestWeightKg } from '../services/weights';
import { Activity } from '../types';
import { mondayOf } from '../utils/calendar';
import { formatDateBR, toDateKey } from '../utils/date';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

export default function OtherActivityCard() {
  const { user } = useAuth();
  const [list, setList] = useState<Activity[]>([]);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [form, setForm] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const today = toDateKey();
    try {
      const [a, w] = await Promise.all([listActivitiesRange(user.uid, mondayOf(today), today), getLatestWeightKg(user.uid)]);
      setList([...a].sort((x, y) => y.date.localeCompare(x.date)));
      setWeightKg(w);
    } catch {}
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const open = (a: Activity | null) => {
    setEditing(a);
    setForm(true);
  };

  const remove = (a: Activity) =>
    Alert.alert('Excluir atividade', `${ACTIVITY_LABELS[a.type]} em ${formatDateBR(a.date)}`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeActivity(user!.uid, a.id);
            setForm(false);
            await load();
          } catch {
            toast.error('Não foi possível excluir');
          }
        },
      },
    ]);

  return (
    <>
      <Card style={styles.card}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <Text variant="label">Outra atividade</Text>
            {!list.length && (
              <Text variant="caption" tone="muted">
                Corrida, caminhada, bicicleta, natação
              </Text>
            )}
          </View>
          <Pressable onPress={() => open(null)} style={styles.btn} hitSlop={6}>
            <Text variant="label" tone="primary">
              + Registrar
            </Text>
          </Pressable>
        </View>
        {list.map((a) => (
          <Pressable key={a.id} onPress={() => open(a)} style={styles.row}>
            <Ionicons name={ACTIVITY_ICONS[a.type]} size={20} color={colors.primaryLight} />
            <Text variant="body" style={styles.flex} numberOfLines={1}>
              {ACTIVITY_LABELS[a.type]} · {a.durationMin} min
            </Text>
            <Text variant="caption" tone="muted">
              {formatDateBR(a.date)}
            </Text>
          </Pressable>
        ))}
      </Card>
      {user && (
        <ActivityFormModal
          visible={form}
          uid={user.uid}
          weightKg={weightKg}
          editing={editing}
          onClose={() => setForm(false)}
          onSaved={() => {
            setForm(false);
            load();
          }}
          onDelete={remove}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'transparent', borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  flex: { flex: 1 },
  btn: { minHeight: 56, justifyContent: 'center', paddingHorizontal: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
});
