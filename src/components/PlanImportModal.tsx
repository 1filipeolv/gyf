import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import Card from './Card';
import Chip from './Chip';
import ExercisePickerModal from './ExercisePickerModal';
import Text from './Text';
import { useExercises } from '../hooks/useExercises';
import { Exercise } from '../types';
import { matchExercise, parsePlanText } from '../utils/planImport';
import { colors, radius, spacing } from '../theme';

export type ResolvedDay = {
  name: string;
  exercises: { exercise: Exercise; sets: number; repsMin: number; repsMax: number }[];
};

type Item = {
  rawName: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  exercise?: Exercise;
  candidates: Exercise[];
};

type Draft = { name: string; items: Item[] };

type Props = { visible: boolean; onClose: () => void; onDone: (days: ResolvedDay[]) => void };

const EXAMPLE = 'Upper A\nSupino reto 4x8-12\nRemada curvada 3x10\n\nLower A\nAgachamento livre 4x6-8';

const reps = (i: Item) => `${i.sets}x${i.repsMin === i.repsMax ? i.repsMin : `${i.repsMin}-${i.repsMax}`}`;

export default function PlanImportModal({ visible, onClose, onDone }: Props) {
  const { all } = useExercises();
  const [text, setText] = useState('');
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [error, setError] = useState('');
  const [pick, setPick] = useState<{ d: number; i: number } | null>(null);

  const pending = useMemo(
    () => (drafts ?? []).reduce((n, d) => n + d.items.filter((i) => !i.exercise).length, 0),
    [drafts]
  );

  const review = () => {
    const parsed = parsePlanText(text);
    if (!parsed.length) {
      setError('Não encontrei nenhum exercício. Use uma linha de título para cada dia e linhas como "Supino reto 4x8-12".');
      return;
    }
    setError('');
    setDrafts(
      parsed.map((d) => ({
        name: d.name,
        items: d.exercises.map((e) => {
          const m = matchExercise(e.rawName, all);
          return {
            rawName: e.rawName,
            sets: e.sets,
            repsMin: e.repsMin,
            repsMax: e.repsMax,
            exercise: m.status === 'ok' ? m.exercise : undefined,
            candidates: m.status === 'ambiguous' ? m.candidates : [],
          };
        }),
      }))
    );
  };

  const setExercise = (d: number, i: number, exercise: Exercise | undefined) =>
    setDrafts((list) =>
      list
        ? list.map((day, di) =>
            di !== d ? day : { ...day, items: day.items.map((it, ii) => (ii === i ? { ...it, exercise } : it)) }
          )
        : list
    );

  const removeItem = (d: number, i: number) =>
    setDrafts((list) =>
      list
        ? list
            .map((day, di) => (di !== d ? day : { ...day, items: day.items.filter((_, ii) => ii !== i) }))
            .filter((day) => day.items.length > 0)
        : list
    );

  const close = () => {
    setDrafts(null);
    setText('');
    setError('');
    onClose();
  };

  const confirm = () => {
    if (!drafts || pending) return;
    onDone(
      drafts.map((d) => ({
        name: d.name,
        exercises: d.items.map((i) => ({
          exercise: i.exercise as Exercise,
          sets: i.sets,
          repsMin: i.repsMin,
          repsMax: i.repsMax,
        })),
      }))
    );
    close();
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.head}>
            <Text variant="title">{drafts ? 'Revisar exercícios' : 'Importar de texto'}</Text>
            <Pressable onPress={close} hitSlop={10}>
              <Ionicons name="close" size={26} color={colors.text} />
            </Pressable>
          </View>

          {!drafts ? (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
              <Text variant="body" tone="muted">
                Cole sua planilha. Uma linha de título para cada dia e, abaixo, um exercício por linha com séries e repetições.
              </Text>
              <View style={styles.example}>
                <Text variant="caption" tone="muted">
                  Exemplo
                </Text>
                <Text variant="caption">{EXAMPLE}</Text>
              </View>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                placeholder="Cole aqui"
                placeholderTextColor={colors.muted}
                style={styles.input}
                textAlignVertical="top"
                autoCapitalize="sentences"
              />
              {!!error && (
                <Text variant="caption" tone="danger" style={styles.err}>
                  {error}
                </Text>
              )}
              <Button title="Revisar" onPress={review} disabled={!text.trim()} />
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={styles.body}>
              <Text variant="body" tone="muted">
                {pending
                  ? `${pending} exercício(s) precisam de uma escolha antes de salvar.`
                  : 'Tudo certo. Confira e confirme para criar os dias do plano.'}
              </Text>
              {drafts.map((d, di) => (
                <Card key={di}>
                  <Text variant="subtitle">{d.name}</Text>
                  {d.items.map((it, ii) => (
                    <View key={ii} style={styles.item}>
                      <View style={styles.itemHead}>
                        <Ionicons
                          name={it.exercise ? 'checkmark-circle' : 'alert-circle'}
                          size={22}
                          color={it.exercise ? colors.success : colors.warning}
                        />
                        <View style={styles.flex}>
                          <Text variant="body" style={styles.bold}>
                            {it.exercise ? it.exercise.name : it.rawName}
                          </Text>
                          <Text variant="caption" tone="muted">
                            {it.exercise && it.exercise.name !== it.rawName ? `Você escreveu: ${it.rawName} · ` : ''}
                            {reps(it)}
                          </Text>
                        </View>
                        <Pressable onPress={() => removeItem(di, ii)} hitSlop={10} accessibilityLabel="Remover">
                          <Ionicons name="trash-outline" size={20} color={colors.muted} />
                        </Pressable>
                      </View>
                      {!it.exercise && (
                        <View style={styles.choices}>
                          {it.candidates.map((c) => (
                            <Chip key={c.id} label={c.name} onPress={() => setExercise(di, ii, c)} />
                          ))}
                          <Chip label="Escolher ou criar" onPress={() => setPick({ d: di, i: ii })} />
                        </View>
                      )}
                      {!!it.exercise && (
                        <Pressable onPress={() => setPick({ d: di, i: ii })} hitSlop={6}>
                          <Text variant="caption" tone="primary">
                            Trocar exercício
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  ))}
                </Card>
              ))}
              <Button
                title={`Criar ${drafts.length} dia(s)`}
                onPress={confirm}
                disabled={pending > 0 || drafts.length === 0}
              />
              <View style={styles.gap} />
              <Button title="Voltar ao texto" variant="ghost" onPress={() => setDrafts(null)} />
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
      <ExercisePickerModal
        visible={visible && !!pick}
        onClose={() => setPick(null)}
        onSelect={(ex) => pick && setExercise(pick.d, pick.i, ex)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  body: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  example: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.compact },
  input: {
    minHeight: 220,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    padding: spacing.md,
    fontSize: 16,
  },
  err: { marginTop: -spacing.sm },
  item: { marginTop: spacing.md, gap: spacing.sm },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  gap: { height: spacing.sm },
});
