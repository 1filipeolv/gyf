import React, { useCallback, useRef, useState } from 'react';
import { toast } from '../utils/toast';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import ListRow from '../components/ListRow';
import PlanImportModal, { ResolvedDay } from '../components/PlanImportModal';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { getPlan, listPlans, removePlan, savePlan } from '../services/plans';
import { listRoutines, saveRoutine } from '../services/routines';
import { Plan, Routine } from '../types';
import { RootStackParamList } from '../navigation/types';
import { moveItem } from '../utils/plan';
import { uid as makeId } from '../utils/workout';
import { colors, spacing } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PlanEdit'>;

export default function PlanEditScreen({ route, navigation }: Props) {
  const { user } = useAuth();
  const initial = route.params?.plan;
  const [planId, setPlanId] = useState<string | undefined>(initial?.id);
  const [name, setName] = useState(initial?.name ?? '');
  const [routineIds, setRoutineIds] = useState<string[]>(initial?.routineIds ?? []);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [importing, setImporting] = useState(false);
  const [existing, setExisting] = useState(false);
  const [saving, setSaving] = useState(false);
  const meta = useRef<Pick<Plan, 'active' | 'createdAt'> | null>(
    initial ? { active: initial.active, createdAt: initial.createdAt } : null
  );

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      listRoutines(user.uid)
        .then(setRoutines)
        .catch(() => {});
      if (planId) {
        getPlan(user.uid, planId)
          .then((p) => p && setRoutineIds(p.routineIds))
          .catch(() => {});
      }
    }, [user, planId])
  );

  const byId = (id: string) => routines.find((r) => r.id === id);
  const validIds = routineIds.filter((id) => !!byId(id));

  const persist = async (ids: string[] = routineIds): Promise<string | null> => {
    if (!user) return null;
    let active = meta.current?.active;
    if (active === undefined) {
      const others = await listPlans(user.uid).catch(() => [] as Plan[]);
      active = !others.some((p) => p.active);
    }
    const id = await savePlan(user.uid, {
      id: planId,
      createdAt: meta.current?.createdAt,
      name: name.trim() || 'Meu plano',
      active,
      routineIds: ids,
    });
    meta.current = { active, createdAt: meta.current?.createdAt ?? Date.now() };
    setPlanId(id);
    if (!name.trim()) setName('Meu plano');
    return id;
  };

  const save = async () => {
    setSaving(true);
    try {
      await persist(validIds);
      navigation.goBack();
    } catch {
      toast.error('Não foi possível salvar o plano.');
      setSaving(false);
    }
  };

  const newDay = async () => {
    try {
      const id = await persist();
      if (id) navigation.navigate('RoutineEdit', { planId: id });
    } catch {
      toast.error('Não foi possível salvar o plano.');
    }
  };

  const editDay = async (r: Routine) => {
    try {
      await persist();
      navigation.navigate('RoutineEdit', { routine: r });
    } catch {
      toast.error('Não foi possível salvar o plano.');
    }
  };

  const importDays = async (days: ResolvedDay[]) => {
    if (!user) return;
    try {
      const ids: string[] = [];
      for (const d of days) {
        const id = await saveRoutine(user.uid, {
          name: d.name,
          exercises: d.exercises.map((e, i) => ({
            id: makeId(),
            exerciseId: e.exercise.id,
            exerciseName: e.exercise.name,
            primaryMuscle: e.exercise.primaryMuscle,
            order: i,
            targetSets: e.sets,
            targetRepsMin: e.repsMin,
            targetRepsMax: e.repsMax,
          })),
        });
        ids.push(id);
      }
      const next = [...routineIds, ...ids];
      setRoutineIds(next);
      await persist(next);
      setRoutines(await listRoutines(user.uid));
    } catch {
      toast.error('Não foi possível criar os dias do plano.');
    }
  };

  const addExisting = (r: Routine) => {
    setRoutineIds((l) => (l.includes(r.id) ? l : [...l, r.id]));
    setExisting(false);
  };

  const remove = () =>
    Alert.alert('Excluir plano', 'Os treinos (dias) continuam salvos. Só o plano é removido.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          if (!user || !planId) return;
          await removePlan(user.uid, planId);
          navigation.goBack();
        },
      },
    ]);

  const available = routines.filter((r) => !routineIds.includes(r.id));

  return (
    <View style={styles.wrap}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Input label="Nome do plano" value={name} onChangeText={setName} placeholder="Ex: Upper/Lower" autoCapitalize="sentences" />
        <Text variant="caption" tone="muted" style={styles.meta}>
          Meta semanal: {validIds.length} treino(s), um por dia do plano.
        </Text>

        <SectionTitle title={`Dias do plano (${validIds.length})`} />
        {validIds.length === 0 && (
          <Text variant="body" tone="muted" style={styles.empty}>
            Adicione os dias na ordem em que você treina. Depois do último, o app volta ao primeiro.
          </Text>
        )}
        {validIds.map((id, i) => {
          const r = byId(id) as Routine;
          return (
            <Card key={id} onPress={() => editDay(r)}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="subtitle">
                    {i + 1}. {r.name}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {r.exercises.length} exercício(s)
                  </Text>
                </View>
                <Pressable onPress={() => setRoutineIds(moveItem(validIds, i, -1))} hitSlop={8} style={styles.icon} accessibilityLabel="Subir">
                  <Ionicons name="chevron-up" size={24} color={i === 0 ? colors.border : colors.muted} />
                </Pressable>
                <Pressable onPress={() => setRoutineIds(moveItem(validIds, i, 1))} hitSlop={8} style={styles.icon} accessibilityLabel="Descer">
                  <Ionicons name="chevron-down" size={24} color={i === validIds.length - 1 ? colors.border : colors.muted} />
                </Pressable>
                <Pressable onPress={() => setRoutineIds(validIds.filter((x) => x !== id))} hitSlop={8} style={styles.icon} accessibilityLabel="Tirar do plano">
                  <Ionicons name="trash-outline" size={22} color={colors.muted} />
                </Pressable>
              </View>
            </Card>
          );
        })}

        <Button title="Novo dia" icon="add" variant="secondary" onPress={newDay} style={styles.gap} />
        {available.length > 0 && (
          <Button title="Usar treino que já existe" variant="ghost" onPress={() => setExisting(true)} style={styles.gap} />
        )}
        <Button title="Importar de texto" icon="clipboard-outline" variant="ghost" onPress={() => setImporting(true)} style={styles.gap} />

        <View style={styles.save}>
          <Button title="Salvar plano" onPress={save} loading={saving} />
          {!!planId && (
            <>
              <View style={styles.gap} />
              <Button title="Excluir plano" variant="danger" onPress={remove} />
            </>
          )}
        </View>
        <View style={styles.end} />
      </ScrollView>

      <PlanImportModal visible={importing} onClose={() => setImporting(false)} onDone={importDays} />

      <Modal visible={existing} animationType="slide" onRequestClose={() => setExisting(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHead}>
            <Text variant="title">Treinos salvos</Text>
            <Pressable onPress={() => setExisting(false)} hitSlop={10}>
              <Ionicons name="close" size={26} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            {available.map((r) => (
              <ListRow key={r.id} icon="barbell-outline" title={r.name} detail={`${r.exercises.length} exercício(s)`} onPress={() => addExisting(r)} chevron={false} />
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: spacing.md },
  meta: { marginTop: -spacing.sm },
  empty: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  icon: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  gap: { marginTop: spacing.sm },
  save: { marginTop: spacing.lg },
  end: { height: spacing.xl },
  modal: { flex: 1, backgroundColor: colors.bg },
  modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  modalBody: { padding: spacing.md },
});
