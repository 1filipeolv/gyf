import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { haptic } from '../utils/haptics';
import { WorkoutSet } from '../types';
import { useWorkout } from '../contexts/WorkoutContext';
import { parseNum } from '../utils/workout';
import { REPS_STEP, WEIGHT_STEP_KG } from '../constants/workout';
import { colors, radius, spacing } from '../theme';

type Planned = { weightKg: number; reps: number };

type Props = {
  exId: string;
  set: WorkoutSet;
  index: number;
  previous?: WorkoutSet;
  planned?: Planned;
  prevKg?: number;
  repsMin?: number;
  repsMax?: number;
  bodyweight: boolean;
};

const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

const prevText = (p: WorkoutSet | undefined, bodyweight: boolean) => {
  if (!p) return '—';
  return bodyweight || p.weightKg === 0 ? `${p.reps} reps` : `${fmt(p.weightKg)} kg × ${p.reps}`;
};

const cleanKg = (t: string) => {
  const v = t.replace(/[^0-9.,]/g, '');
  const i = v.search(/[.,]/);
  if (i < 0) return v;
  return v.slice(0, i + 1) + v.slice(i + 1).replace(/[.,]/g, '');
};

const cleanReps = (t: string) => t.replace(/\D/g, '');

const useHold = (fn: () => void) => {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const f = useRef(fn);
  f.current = fn;
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  return {
    onPress: () => f.current(),
    onLongPress: () => {
      stop();
      f.current();
      timer.current = setInterval(() => f.current(), 120);
    },
    onPressOut: stop,
    delayLongPress: 400,
  };
};

export default function SetRow({
  exId,
  set,
  index,
  previous,
  planned,
  prevKg,
  repsMin,
  repsMax,
  bodyweight,
}: Props) {
  const { updateSet, toggleSet, removeSet, completeSet } = useWorkout();
  const [kg, setKg] = useState(set.weightKg ? fmt(set.weightKg) : '');
  const [reps, setReps] = useState(set.reps ? String(set.reps) : '');
  const kgRef = useRef(set.weightKg);
  const repsRef = useRef(set.reps);
  kgRef.current = set.weightKg;
  repsRef.current = set.reps;

  useEffect(() => {
    if (parseNum(kg) !== set.weightKg) setKg(set.weightKg ? fmt(set.weightKg) : '');
    if (Math.round(parseNum(reps)) !== set.reps) setReps(set.reps ? String(set.reps) : '');
  }, [set.weightKg, set.reps]);

  const stepKg = (dir: 1 | -1) => {
    const next = Math.max(0, Math.round((kgRef.current + dir * WEIGHT_STEP_KG) * 100) / 100);
    if (next === kgRef.current) return;
    kgRef.current = next;
    haptic.select();
    setKg(next ? fmt(next) : '');
    updateSet(exId, set.id, { weightKg: next });
  };

  const stepReps = (dir: 1 | -1) => {
    const next = Math.max(0, repsRef.current + dir * REPS_STEP);
    if (next === repsRef.current) return;
    repsRef.current = next;
    haptic.select();
    setReps(next ? String(next) : '');
    updateSet(exId, set.id, { reps: next });
  };

  const kgMinus = useHold(() => stepKg(-1));
  const kgPlus = useHold(() => stepKg(1));
  const repsMinus = useHold(() => stepReps(-1));
  const repsPlus = useHold(() => stepReps(1));

  const asPlanned = () => {
    if (!planned) return;
    haptic.medium();
    completeSet(exId, set.id, { weightKg: planned.weightKg, reps: planned.reps });
  };

  const hasTarget = !!repsMin && !!repsMax;
  const repsColor =
    hasTarget && set.reps > 0
      ? set.reps >= repsMin! && set.reps <= repsMax!
        ? colors.success
        : colors.warning
      : colors.text;

  const kgHint = prevKg ?? previous?.weightKg;
  const kgPlaceholder = kgHint ? fmt(kgHint) : '0';
  const repsPlaceholder = hasTarget ? `${repsMin}-${repsMax}` : 'reps';
  const canComplete = set.reps > 0 && (bodyweight || set.weightKg > 0);

  return (
    <View style={[styles.wrap, set.completed && styles.done]}>
      <View style={styles.top}>
        <Text style={styles.idx}>Série {index + 1}</Text>
        <Text style={styles.prev} numberOfLines={1}>
          Anterior: {prevText(previous, bodyweight)}
        </Text>
        {!set.completed && planned && (
          <Pressable onPress={asPlanned} style={styles.planned} hitSlop={8}>
            <Ionicons name="flash" size={14} color={colors.text} />
            <Text style={styles.plannedText}>Como planejado</Text>
          </Pressable>
        )}
        {set.completed && typeof set.restSec === 'number' && (
          <Text style={styles.rest}>desc. {set.restSec}s</Text>
        )}
        <Pressable onPress={() => removeSet(exId, set.id)} hitSlop={12} style={styles.del}>
          <Ionicons name="close" size={18} color={colors.muted} />
        </Pressable>
      </View>
      {!bodyweight && (
        <>
          <Text style={styles.label}>CARGA (kg)</Text>
          <View style={styles.line}>
            <Pressable {...kgMinus} style={styles.step}>
              <Ionicons name="remove" size={24} color={colors.text} />
            </Pressable>
            <View style={styles.field}>
              <TextInput
                style={styles.input}
                value={kg}
                onChangeText={(t) => {
                  const v = cleanKg(t);
                  setKg(v);
                  updateSet(exId, set.id, { weightKg: parseNum(v) });
                }}
                placeholder={kgPlaceholder}
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                selectTextOnFocus
              />
              <Text style={styles.unit} pointerEvents="none">
                kg
              </Text>
            </View>
            <Pressable {...kgPlus} style={styles.step}>
              <Ionicons name="add" size={24} color={colors.text} />
            </Pressable>
          </View>
        </>
      )}
      <Text style={styles.label}>REPS</Text>
      <View style={styles.line}>
        <Pressable {...repsMinus} style={styles.step}>
          <Ionicons name="remove" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.field}>
          <TextInput
            style={[styles.input, { color: repsColor }]}
            value={reps}
            onChangeText={(t) => {
              const v = cleanReps(t);
              setReps(v);
              updateSet(exId, set.id, { reps: parseInt(v, 10) || 0 });
            }}
            placeholder={repsPlaceholder}
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            selectTextOnFocus
          />
        </View>
        <Pressable {...repsPlus} style={styles.step}>
          <Ionicons name="add" size={24} color={colors.text} />
        </Pressable>
        <Pressable
          disabled={!canComplete}
          onPress={() => {
            if (!set.completed) haptic.medium();
            toggleSet(exId, set.id);
          }}
          style={[
            styles.check,
            set.completed && { backgroundColor: colors.success },
            !set.completed && canComplete && { backgroundColor: colors.primary },
            !canComplete && styles.checkOff,
          ]}
        >
          <Ionicons name="checkmark" size={28} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing.sm,
    paddingHorizontal: 6,
    borderRadius: radius.sm,
    marginBottom: 2,
  },
  done: { backgroundColor: 'rgba(52,211,153,0.14)' },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 6, minHeight: 28 },
  idx: { color: colors.text, fontWeight: '700', fontSize: 13 },
  prev: { color: colors.muted, fontSize: 13, flex: 1 },
  rest: { color: colors.muted, fontSize: 12 },
  planned: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    height: 40,
  },
  plannedText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  del: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  step: {
    width: 48,
    height: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    flex: 1,
    minWidth: 0,
    height: 56,
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.sm,
    justifyContent: 'center',
  },
  input: {
    height: 56,
    paddingHorizontal: 36,
    color: colors.text,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
  },
  unit: { position: 'absolute', right: 10, color: colors.muted, fontSize: 13 },
  check: {
    width: 56,
    height: 56,
    marginLeft: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOff: { opacity: 0.4, backgroundColor: colors.border },
});
