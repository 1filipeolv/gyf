import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from './ScreenContainer';
import Banner from './Banner';
import Button from './Button';
import Card from './Card';
import CheckinBanner from './CheckinBanner';
import ProgramBanner from './ProgramBanner';
import Chip from './Chip';
import Input from './Input';
import OtherActivityCard from './OtherActivityCard';
import ListRow from './ListRow';
import ProgressRing from './ProgressRing';
import SectionTitle from './SectionTitle';
import Text from './Text';
import Tutorial from './Tutorial';
import { useAuth } from '../contexts/AuthContext';
import { useWorkout } from '../contexts/WorkoutContext';
import { useExercises } from '../hooks/useExercises';
import { listPlans } from '../services/plans';
import { listRoutines } from '../services/routines';
import { listWorkouts } from '../services/workouts';
import { Plan, Routine, Workout } from '../types';
import { RootStackParamList } from '../navigation/types';
import { toDateKey } from '../utils/date';
import { activePlan, nextDay, weekProgress } from '../utils/plan';
import { colors, spacing } from '../theme';

const WEEKDAY_SHORT_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const range = (r: Routine['exercises'][number]) =>
  `${r.targetSets}x${r.targetRepsMin === r.targetRepsMax ? r.targetRepsMin : `${r.targetRepsMin}-${r.targetRepsMax}`}`;

type HomeProps = { top?: React.ReactNode };

export default function WorkoutHome({ top }: HomeProps) {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { start, startFromRoutine } = useWorkout();
  const { custom } = useExercises();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [free, setFree] = useState(false);
  const [more, setMore] = useState(false);
  const [name, setName] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      Promise.all([
        listPlans(user.uid).catch(() => [] as Plan[]),
        listRoutines(user.uid).catch(() => [] as Routine[]),
        listWorkouts(user.uid).catch(() => [] as Workout[]),
      ]).then(([p, r, w]) => {
        setPlans(p);
        setRoutines(r);
        setWorkouts(w);
        setPicked(null);
        setLoaded(true);
      });
    }, [user])
  );

  const plan = activePlan(plans);
  const days = useMemo(
    () => (plan ? (plan.routineIds.map((id) => routines.find((r) => r.id === id)).filter(Boolean) as Routine[]) : []),
    [plan, routines]
  );
  const effective = useMemo(() => ({ routineIds: days.map((d) => d.id) }), [days]);
  const suggestedId = useMemo(() => nextDay(effective, workouts), [effective, workouts]);
  const week = useMemo(() => weekProgress(effective, workouts, toDateKey()), [effective, workouts]);

  const hasPlan = days.length > 0;
  const selectedId = picked ?? suggestedId;
  const selected = hasPlan ? days.find((d) => d.id === selectedId) ?? days[0] : null;
  const isSuggested = !!selected && selected.id === suggestedId;
  const dayIndex = selected ? days.findIndex((d) => d.id === selected.id) + 1 : 0;

  const wd = new Date().getDay();
  const todays = !hasPlan ? routines.find((r) => r.weekdays?.includes(wd)) : undefined;
  const hero = selected ?? todays ?? null;
  const others = routines.filter((r) => r.id !== hero?.id);

  return (
    <ScreenContainer title="Treino" subtitle={plan && hasPlan ? plan.name : undefined} avatar>
      <Tutorial id="workout" />
      {top}
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <CheckinBanner />
        <ProgramBanner />
        {hero ? (
          <Card variant="highlight">
            <View style={styles.top}>
              <View style={styles.flex}>
                <Text variant="label" tone="primary">
                  {hasPlan ? (isSuggested ? 'HOJE' : 'DIA ESCOLHIDO') : 'TREINO DE HOJE'}
                </Text>
                <Text variant="title" numberOfLines={2}>
                  {hasPlan && isSuggested ? `Hoje: ${hero.name}` : hero.name}
                </Text>
                {hasPlan && (
                  <Text variant="caption" tone="muted">
                    Dia {dayIndex} de {days.length}
                  </Text>
                )}
              </View>
              {hasPlan && (
                <ProgressRing size={84} strokeWidth={9} progress={week.meta ? week.feitos / week.meta : 0}>
                  <Text variant="subtitle">
                    {week.feitos}/{week.meta}
                  </Text>
                </ProgressRing>
              )}
            </View>
            <View style={styles.list}>
              {hero.exercises.slice(0, 6).map((e) => (
                <Text key={e.id} variant="body" tone="muted" numberOfLines={1}>
                  {e.exerciseName} · {range(e)}
                </Text>
              ))}
              {hero.exercises.length > 6 && (
                <Text variant="caption" tone="muted">
                  + {hero.exercises.length - 6} exercícios
                </Text>
              )}
            </View>
            <Button title="Iniciar treino" size="xl" onPress={() => startFromRoutine(hero, custom)} />
            {hasPlan && (
              <Text variant="caption" tone="muted" style={styles.center}>
                {week.feitos} de {week.meta} nesta semana
              </Text>
            )}
          </Card>
        ) : (
          loaded && (
            <Card variant="highlight">
              <Text variant="title">{routines.length ? 'Sem treino planejado' : 'Crie seu plano de treino'}</Text>
              <Text variant="body" tone="muted" style={styles.hint}>
                {routines.length
                  ? 'Ative ou crie um plano para o app dizer qual é o treino de hoje.'
                  : 'Monte os seus dias de treino (ou cole a sua planilha) e o app passa a sugerir o treino de hoje.'}
              </Text>
              <Button title="Criar plano" size="xl" onPress={() => nav.navigate('PlanEdit', {})} />
            </Card>
          )
        )}

        {hasPlan && week.feitos >= week.meta && week.meta > 0 && (
          <Banner kind="success" text="Meta da semana batida. Bom trabalho!" />
        )}

        {hasPlan && days.length > 1 && (
          <>
            <SectionTitle title="Trocar o dia" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
              {days.map((d) => (
                <Chip
                  key={d.id}
                  label={`${week.doneIds.includes(d.id) ? '✓ ' : ''}${d.name}`}
                  selected={d.id === selected?.id}
                  onPress={() => setPicked(d.id)}
                />
              ))}
            </ScrollView>
          </>
        )}

        <OtherActivityCard />

        {!hasPlan && !!plans.length && (
          <ListRow icon="clipboard-outline" title="Meus planos" detail="Ativar um plano que você já criou" onPress={() => nav.navigate('Plans')} />
        )}

        <Pressable onPress={() => setFree((f) => !f)} style={styles.link} hitSlop={8}>
          <Text variant="label" tone="muted">
            Treino livre
          </Text>
          <Ionicons name={free ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
        </Pressable>
        {free && (
          <View>
            <Input label="Nome do treino" value={name} onChangeText={setName} placeholder="Ex: Peito e tríceps" autoCapitalize="sentences" />
            <Button
              title="Iniciar treino livre"
              variant="secondary"
              onPress={() => {
                start(name);
                setName('');
              }}
            />
          </View>
        )}

        <Pressable onPress={() => setMore((m) => !m)} style={styles.link} hitSlop={8}>
          <Text variant="label" tone="muted">
            Mais opções
          </Text>
          <Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
        </Pressable>
        {more && (
          <View>
            {!hasPlan &&
              others.map((r) => (
                <ListRow
                  key={r.id}
                  icon="play-outline"
                  title={r.name}
                  detail={`${r.exercises.length} exercícios${r.weekdays?.length ? ` · ${r.weekdays.map((d) => WEEKDAY_SHORT_PT[d]).join(', ')}` : ''}`}
                  onPress={() => startFromRoutine(r, custom)}
                  chevron={false}
                />
              ))}
            <ListRow icon="clipboard-outline" title="Meus planos" detail="Criar, ativar e arquivar planos" onPress={() => nav.navigate('Plans')} />
            <ListRow icon="list-outline" title="Meus treinos" detail="Todos os dias que você já criou" onPress={() => nav.navigate('Routines')} />
            <ListRow icon="walk-outline" title="Atividades extras" detail="Histórico de corrida, caminhada, bicicleta, natação" onPress={() => nav.navigate('Activities')} />
            <ListRow icon="calendar-outline" title="Calendário" detail="Presença e sequência de treinos" onPress={() => nav.navigate('Calendar')} />
            <ListRow icon="time-outline" title="Histórico de treinos" detail="Todos os treinos salvos" onPress={() => nav.navigate('History')} />
            <ListRow icon="barbell-outline" title="Exercícios" detail="Biblioteca e exercícios seus" onPress={() => nav.navigate('Library')} />
          </View>
        )}
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  list: { marginVertical: spacing.md, gap: 2 },
  center: { textAlign: 'center', marginTop: spacing.sm },
  hint: { marginVertical: spacing.sm },
  chips: { flexGrow: 0, marginBottom: spacing.sm },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: 56, marginTop: spacing.sm },
  end: { height: spacing.xl },
});
