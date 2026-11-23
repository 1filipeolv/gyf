import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import BarChart from '../components/BarChart';
import Button from '../components/Button';
import Card from '../components/Card';
import CheckinBanner from '../components/CheckinBanner';
import Chips from '../components/Chips';
import DailyReminderCard from '../components/DailyReminderCard';
import Input from '../components/Input';
import ProgressRing from '../components/ProgressRing';
import ScreenContainer from '../components/ScreenContainer';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import Tutorial from '../components/Tutorial';
import { useAuth } from '../contexts/AuthContext';
import { getProfile } from '../services/db';
import { getDailyLog, listDailyLogs, saveDailyLog } from '../services/dailyLogs';
import { updateProfile } from '../services/profile';
import { getLatestWeightKg } from '../services/weights';
import { DailyLog } from '../types';
import { stepsKcal } from '../utils/energy';
import { addDays, formatDateBR, toDateKey } from '../utils/date';
import { haptic } from '../utils/haptics';
import { toast } from '../utils/toast';
import { colors, radius, spacing } from '../theme';

const DEFAULT_GOAL = 8000;
const QUALITY = ['1', '2', '3', '4', '5'].map((k) => ({ key: k, label: k }));
const nf = (n: number) => n.toLocaleString('pt-BR');
const hf = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const avg = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);

export default function StepsScreen() {
  const { user } = useAuth();
  const today = toDateKey();
  const [date, setDate] = useState(today);
  const [steps, setSteps] = useState(0);
  const [sleep, setSleep] = useState(0);
  const [quality, setQuality] = useState(0);
  const [goal, setGoal] = useState(DEFAULT_GOAL);
  const [editGoal, setEditGoal] = useState(false);
  const [goalText, setGoalText] = useState('');
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    try {
      setLogs(await listDailyLogs(user.uid, addDays(today, -13), today));
    } catch {}
  }, [user, today]);

  const loadDay = useCallback(async () => {
    if (!user) return;
    try {
      const l = await getDailyLog(user.uid, date);
      setSteps(l?.steps ?? 0);
      setSleep(l?.sleepHours ?? 0);
      setQuality(l?.sleepQuality ?? 0);
    } catch {}
  }, [user, date]);

  useFocusEffect(
    useCallback(() => {
      loadDay();
      loadHistory();
      if (!user) return;
      getLatestWeightKg(user.uid).then(setWeightKg).catch(() => {});
      getProfile(user.uid)
        .then((p) => p?.stepsGoal && setGoal(p.stepsGoal))
        .catch(() => {});
    }, [loadDay, loadHistory, user])
  );

  const commit = (next: { steps: number; sleep: number; quality: number }) => {
    setSteps(next.steps);
    setSleep(next.sleep);
    setQuality(next.quality);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (!user) return;
      try {
        await saveDailyLog(user.uid, date, { steps: next.steps, sleepHours: next.sleep, sleepQuality: next.quality });
        loadHistory();
      } catch {
        toast.error('Não foi possível salvar');
      }
    }, 600);
  };

  const move = (delta: number) => {
    const next = addDays(date, delta);
    if (next > today) return;
    haptic.select();
    setDate(next);
  };

  const saveGoal = async () => {
    const v = Math.round(Number(goalText.replace(/\D/g, '')));
    if (!user || v < 1000 || v > 100000) return toast.error('Informe uma meta de 1.000 a 100.000');
    try {
      await updateProfile(user.uid, { stepsGoal: v });
      setGoal(v);
      setEditGoal(false);
    } catch {
      toast.error('Não foi possível salvar a meta');
    }
  };

  const series = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = addDays(today, -13 + i);
        const l = logs.find((x) => x.date === d);
        return { date: d, label: d.slice(8), steps: l?.steps ?? 0, sleep: l?.sleepHours ?? 0 };
      }),
    [logs, today]
  );
  const last7 = series.slice(-7);
  const stepsAvg = avg(last7.filter((s) => s.steps).map((s) => s.steps));
  const sleepAvg = avg(last7.filter((s) => s.sleep).map((s) => s.sleep));
  const isToday = date === today;

  return (
    <ScreenContainer title="Passos e sono" subtitle={isToday ? 'Hoje' : formatDateBR(date)} avatar>
      <Tutorial id="steps" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <CheckinBanner />
        <View style={styles.nav}>
          <Pressable onPress={() => move(-1)} style={styles.navBtn} hitSlop={6}>
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </Pressable>
          <Text variant="subtitle" style={styles.navText}>
            {isToday ? 'Hoje' : formatDateBR(date)}
          </Text>
          <Pressable onPress={() => move(1)} disabled={isToday} style={[styles.navBtn, isToday && styles.off]} hitSlop={6}>
            <Ionicons name="chevron-forward" size={26} color={colors.text} />
          </Pressable>
        </View>

        <Card variant="highlight" style={styles.center}>
          <ProgressRing size={160} strokeWidth={14} progress={goal ? steps / goal : 0}>
            <Text variant="title">{nf(steps)}</Text>
            <Text variant="caption" tone="muted">
              de {nf(goal)}
            </Text>
          </ProgressRing>
          {editGoal ? (
            <View style={styles.full}>
              <Input label="Meta de passos por dia" value={goalText} onChangeText={setGoalText} keyboardType="number-pad" placeholder="8000" />
              <Button title="Salvar meta" onPress={saveGoal} />
            </View>
          ) : (
            <Pressable
              onPress={() => {
                setGoalText(String(goal));
                setEditGoal(true);
              }}
              style={styles.goalBtn}
            >
              <Text variant="label" tone="primary">
                Meta: {nf(goal)} · editar
              </Text>
            </Pressable>
          )}
          <TextInput
            value={steps ? String(steps) : ''}
            onChangeText={(t) => commit({ steps: Math.min(100000, Number(t.replace(/\D/g, '')) || 0), sleep, quality })}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={colors.muted}
            style={styles.big}
            accessibilityLabel="Passos do dia"
          />
          <View style={styles.row}>
            {[1000, 2000, 5000].map((n) => (
              <Button
                key={n}
                title={`+${nf(n)}`}
                variant="secondary"
                style={styles.flex}
                onPress={() => commit({ steps: Math.min(100000, steps + n), sleep, quality })}
              />
            ))}
          </View>
          {steps > 0 && weightKg ? (
            <Text variant="body" style={styles.kcal}>
              {isToday ? 'Seus passos de hoje gastaram' : 'Seus passos deste dia gastaram'} cerca de {nf(stepsKcal(steps, weightKg))} kcal.
            </Text>
          ) : !weightKg ? (
            <Text variant="caption" tone="muted" style={styles.kcal}>
              Registre seu peso na aba Corpo para ver o gasto em kcal.
            </Text>
          ) : null}
          <Text variant="caption" tone="muted" style={styles.kcal}>
            O valor do dia entra no Balanço de calorias.
          </Text>
        </Card>

        <Card>
          <Text variant="label" tone="muted">
            SONO
          </Text>
          <View style={styles.sleepRow}>
            <Text variant="title" style={styles.flex}>
              {sleep ? `${hf(sleep)} h` : '— h'}
            </Text>
            <Button title="−" variant="secondary" style={styles.step} onPress={() => commit({ steps, sleep: Math.max(0, sleep - 0.5), quality })} />
            <Button title="+" variant="secondary" style={styles.step} onPress={() => commit({ steps, sleep: Math.min(16, sleep + 0.5), quality })} />
          </View>
          <Text variant="caption" tone="muted" style={styles.gap}>
            Qualidade do sono (1 = péssima, 5 = ótima)
          </Text>
          <Chips options={QUALITY} value={String(quality)} onChange={(k) => commit({ steps, sleep, quality: quality === Number(k) ? 0 : Number(k) })} />
        </Card>

        <View style={styles.row}>
          <Card style={styles.flex}>
            <Text variant="caption" tone="muted">
              Média de passos (7 dias)
            </Text>
            <Text variant="title">{stepsAvg ? nf(Math.round(stepsAvg)) : '—'}</Text>
          </Card>
          <Card style={styles.flex}>
            <Text variant="caption" tone="muted">
              Média de sono (7 dias)
            </Text>
            <Text variant="title">{sleepAvg ? `${hf(sleepAvg)} h` : '—'}</Text>
          </Card>
        </View>

        <SectionTitle title="Últimos 14 dias" />
        <Card>
          <Text variant="label" style={styles.gap}>
            Passos
          </Text>
          <BarChart data={series.map((s) => ({ label: s.label, value: s.steps }))} format={(v) => hf(v / 1000) + 'k'} />
        </Card>
        <Card>
          <Text variant="label" style={styles.gap}>
            Sono (h)
          </Text>
          <BarChart data={series.map((s) => ({ label: s.label, value: s.sleep }))} format={hf} />
        </Card>

        <SectionTitle title="Lembrete diário" />
        <DailyReminderCard />
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  navBtn: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  navText: { flex: 1, textAlign: 'center' },
  off: { opacity: 0.3 },
  center: { alignItems: 'center' },
  full: { alignSelf: 'stretch', marginTop: spacing.md },
  goalBtn: { minHeight: 48, justifyContent: 'center' },
  big: {
    alignSelf: 'stretch',
    minHeight: 72,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 36,
    fontWeight: '700',
    textAlign: 'center',
    marginVertical: spacing.sm,
  },
  row: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  flex: { flex: 1 },
  kcal: { textAlign: 'center', marginTop: spacing.sm },
  sleepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.sm },
  step: { width: 64 },
  gap: { marginBottom: spacing.sm },
  end: { height: spacing.xl },
});
