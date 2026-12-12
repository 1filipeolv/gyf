import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Banner from './Banner';
import Card from './Card';
import ScreenContainer from './ScreenContainer';
import Text from './Text';
import { Pressable } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { RunData } from '../hooks/useRunData';
import { listByDateRange } from '../services/db';
import { listPlans } from '../services/plans';
import { listRoutines } from '../services/routines';
import { RootStackParamList } from '../navigation/types';
import { ACTIVITY_COLORS } from '../constants/activities';
import { ROLE_LABELS } from '../constants/runProgram';
import { Plan, Routine, Workout } from '../types';
import { addDays, formatDateBR, toDateKey } from '../utils/date';
import { mondayOf } from '../utils/calendar';
import { activePlan } from '../utils/plan';
import { programState } from '../utils/running';
import { sessionSentence } from '../utils/runUi';
import { buildWeekPlan } from '../utils/weekPlan';
import { colors, spacing } from '../theme';

const SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

type Props = { data: RunData; top: React.ReactNode };

export default function WeekHome({ data, top }: Props) {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = toDateKey();
  const monday = mondayOf(today);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      Promise.all([
        listPlans(user.uid).catch(() => [] as Plan[]),
        listRoutines(user.uid).catch(() => [] as Routine[]),
        listByDateRange<Workout>(user.uid, 'workouts', addDays(monday, -7), addDays(monday, 6)).catch(() => [] as Workout[]),
      ]).then(([p, r, w]) => {
        setPlans(p);
        setRoutines(r);
        setWorkouts(w);
      });
    }, [user, monday])
  );

  const state = useMemo(() => programState(data.runs, data.profile?.runStartDate, today), [data.runs, data.profile?.runStartDate, today]);
  const plan = useMemo(
    () =>
      buildWeekPlan({
        today,
        runDays: data.profile?.runDays,
        routines,
        routineIds: activePlan(plans)?.routineIds ?? [],
        workouts,
        runs: data.runs,
        state,
      }),
    [today, data.profile?.runDays, routines, plans, workouts, data.runs, state]
  );

  return (
    <ScreenContainer title="Treino" subtitle={`Semana de ${formatDateBR(plan.monday).slice(0, 5)} a ${formatDateBR(addDays(plan.monday, 6)).slice(0, 5)}`} avatar>
      {top}
      <ScrollView showsVerticalScrollIndicator={false}>
        {plan.warnings.map((w) => (
          <Banner key={w.id + w.text} kind={w.kind === 'warning' ? 'warning' : 'info'} text={w.text} />
        ))}
        {!state.started && (
          <Banner kind="info" text="Comece o programa na aba Corrida para ver as corridas planejadas aqui." />
        )}
        {plan.days.map((d) => (
          <Card key={d.date} variant={d.isToday ? 'highlight' : undefined}>
            <View style={styles.row}>
              <View style={styles.day}>
                <Text variant="subtitle">{SHORT[d.weekday]}</Text>
                <Text variant="caption" tone="muted">
                  {d.date.slice(8)}
                </Text>
              </View>
              <View style={styles.flex}>
                {!d.gym && !d.run && (
                  <Text variant="body" tone="muted">
                    Descanso
                  </Text>
                )}
                {d.gym && (
                  <View style={styles.line}>
                    <View style={[styles.dot, { backgroundColor: ACTIVITY_COLORS.strength }]} />
                    <Text variant="body" style={styles.flex}>
                      {d.gym.name}
                    </Text>
                    {d.gym.done && (
                      <Text variant="caption" style={{ color: colors.success, fontWeight: '700' }}>
                        feito
                      </Text>
                    )}
                  </View>
                )}
                {d.run && (
                  <Pressable
                    disabled={d.run.done || !d.run.session}
                    onPress={() => d.run?.session && nav.navigate('RunGuided', { week: d.run.week, session: d.run.session.index })}
                    style={styles.runBox}
                  >
                    <View style={styles.line}>
                      <View style={[styles.dot, { backgroundColor: ACTIVITY_COLORS.run }]} />
                      <Text variant="body" style={styles.flex}>
                        {d.run.session ? `Corrida ${ROLE_LABELS[d.run.session.role].toLowerCase()} · semana ${d.run.week}, sessão ${d.run.session.index}` : 'Corrida'}
                      </Text>
                      {d.run.done && (
                        <Text variant="caption" style={{ color: colors.success, fontWeight: '700' }}>
                          feito · {d.run.km.toFixed(1).replace('.', ',')} km
                        </Text>
                      )}
                    </View>
                    {!d.run.done && !!d.run.session && (
                      <Text variant="caption" tone="muted" style={styles.indent}>
                        {sessionSentence(d.run.session)}
                      </Text>
                    )}
                  </Pressable>
                )}
              </View>
            </View>
          </Card>
        ))}
        <Text variant="caption" tone="muted" style={styles.note}>
          Os dias de musculação seguem o seu plano ativo; os de corrida seguem os dias definidos para corrida. Os avisos não bloqueiam nada.
        </Text>
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, minHeight: 48 },
  day: { width: 44, alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  runBox: { minHeight: 44, justifyContent: 'center' },
  indent: { marginLeft: 18 },
  note: { marginTop: spacing.sm },
  end: { height: spacing.xl },
});
