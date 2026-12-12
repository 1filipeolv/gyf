import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ScreenContainer from './ScreenContainer';
import Banner from './Banner';
import Button from './Button';
import Card from './Card';
import Chip from './Chip';
import ListRow from './ListRow';
import ProgressRing from './ProgressRing';
import RunIntro from './RunIntro';
import Tutorial from './Tutorial';
import Text from './Text';
import { useAuth } from '../contexts/AuthContext';
import { RunData } from '../hooks/useRunData';
import { updateProfile } from '../services/profile';
import { RootStackParamList } from '../navigation/types';
import { RUN_PROGRAM_WEEKS, RUN_SESSIONS_PER_WEEK, ROLE_LABELS } from '../constants/runProgram';
import { fromDateKey, toDateKey } from '../utils/date';
import { getProgramWeek, needsIntro, nextSession, programState, sessionRunSec, sessionSec, shinAlert, shoeAlerts } from '../utils/running';
import { markTipRead, readShoeAlert, readTipRead } from '../utils/runPrefs';
import { RUN_INTRO_KEY } from '../utils/tutorial';
import { describeSession, fmtSec, painNotice } from '../utils/runUi';
import { colors, spacing } from '../theme';

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

type Props = { data: RunData; top: React.ReactNode };

export default function RunHome({ data, top }: Props) {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = toDateKey();
  const { profile, runs } = data;
  const [viewWeek, setViewWeek] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [introRaw, setIntroRaw] = useState<string | null | undefined>(undefined);
  const [tipRead, setTipRead] = useState(false);
  const [shoeOn, setShoeOn] = useState(true);

  const loadIntro = () =>
    AsyncStorage.getItem(RUN_INTRO_KEY)
      .then(setIntroRaw)
      .catch(() => setIntroRaw(null));

  useEffect(() => {
    loadIntro();
    readShoeAlert().then(setShoeOn);
  }, []);

  const state = useMemo(() => programState(runs, profile?.runStartDate, today), [runs, profile?.runStartDate, today]);
  const next = useMemo(() => nextSession(state, today, profile?.runDays), [state, today, profile?.runDays]);

  const shownWeek = viewWeek ?? state.week;
  const sessionIdx = next?.session.index ?? 1;
  const week = getProgramWeek(shownWeek);
  const session = week.sessions[sessionIdx - 1];
  const done = state.sessionsDone.length;
  const tipWeek = getProgramWeek(state.week).week;

  useEffect(() => {
    setTipRead(false);
    readTipRead(tipWeek).then(setTipRead);
  }, [tipWeek]);

  const shin = useMemo(() => shinAlert(runs), [runs]);
  const shoes = useMemo(() => shoeAlerts(data.shoes, runs), [data.shoes, runs]);

  const start = async () => {
    if (!user) return;
    setStarting(true);
    try {
      await updateProfile(user.uid, { runStartDate: today });
      await data.reload();
    } finally {
      setStarting(false);
    }
  };

  const label = !next ? '' : next.date === today ? 'HOJE' : next.late ? 'SESSÃO ATRASADA' : `PRÓXIMA · ${WEEKDAYS[fromDateKey(next.date).getDay()].toUpperCase()}`;
  const title = !next ? '' : next.date === today ? `Hoje: semana ${shownWeek}, sessão ${session.index}` : `Semana ${shownWeek}, sessão ${session.index}`;
  const verdict = state.lastVerdict;
  const stopText = painNotice(5)?.text ?? '';

  const introActive = introRaw !== undefined && needsIntro(introRaw, !!profile?.runStartDate || runs.length > 0);

  if (introRaw === undefined) {
    return (
      <ScreenContainer title="Treino" avatar>
        {top}
        <ActivityIndicator color={colors.primary} size="large" style={styles.gap} />
      </ScreenContainer>
    );
  }

  if (introActive) {
    return (
      <ScreenContainer title="Treino" subtitle="Programa de corrida" avatar>
        {top}
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <RunIntro data={data} onDone={loadIntro} />
          <View style={styles.end} />
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer title="Treino" subtitle={state.started ? `Semana ${state.week} do programa de corrida` : 'Programa de corrida'} avatar>
      <Tutorial id="run" />
      {top}
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!state.started && (
          <Card variant="highlight">
            <Text variant="title">Programa de corrida</Text>
            <Text variant="body" tone="muted" style={styles.hint}>
              São {RUN_PROGRAM_WEEKS} semanas, {RUN_SESSIONS_PER_WEEK} corridas por semana, alternando trote e caminhada até correr 30 minutos seguidos. Você corre com o relógio e o Strava; o app guia o tempo de cada etapa.
            </Text>
            <Button title="Começar o programa" size="xl" loading={starting} onPress={start} />
          </Card>
        )}

        {!!shin && !(shin.stop && state.stopped) && <Banner kind="warning" title="Atenção na canela" text={shin.text} />}
        {shoeOn && shoes.map((a) => <Banner key={a.id} kind={a.worn ? 'warning' : 'info'} text={a.text} />)}
        {state.started && state.stopped && <Banner kind="warning" title="Pausa na corrida" text={stopText} />}
        {state.started && state.finished && <Banner kind="success" text="Programa concluído. Você chegou aos 30 minutos seguidos." />}
        {state.started && !state.stopped && verdict && verdict.reasons.length > 0 && <Banner kind="warning" text={verdict.reasons[0]} />}
        {state.started && state.reduceTo2 && !state.stopped && <Banner kind="warning" text="Dor na canela: faça só 2 corridas por semana e leve a sério o descanso." />}

        {state.started && next && session && (
          <Card variant="highlight">
            <View style={styles.top}>
              <View style={styles.flex}>
                <Text variant="label" tone="primary">
                  {label}
                </Text>
                <Text variant="title" numberOfLines={2}>
                  {title}
                </Text>
                <Text variant="caption" tone="muted">
                  {ROLE_LABELS[session.role]} · {fmtSec(sessionSec(session))} no total
                  {shownWeek !== state.week ? ' · semana escolhida' : ''}
                </Text>
              </View>
              <ProgressRing size={84} strokeWidth={9} progress={done / RUN_SESSIONS_PER_WEEK}>
                <Text variant="subtitle">
                  {done}/{RUN_SESSIONS_PER_WEEK}
                </Text>
              </ProgressRing>
            </View>
            <View style={styles.list}>
              {describeSession(session).map((t, i) => (
                <Text key={i} variant="body" tone="muted">
                  {t}
                </Text>
              ))}
              <Text variant="caption" tone="muted">
                Corrida: {fmtSec(sessionRunSec(session))}. Esforço 4 a 5 de 10: dá para falar frases curtas.
              </Text>
            </View>
            <Button title="Iniciar" size="xl" onPress={() => nav.navigate('RunGuided', { week: shownWeek, session: session.index })} />
            <Text variant="caption" tone="muted" style={styles.center}>
              {done} de {RUN_SESSIONS_PER_WEEK} nesta semana
            </Text>
          </Card>
        )}

        {state.started && !next && done >= RUN_SESSIONS_PER_WEEK && !state.finished && <Banner kind="success" text="Semana completa. A próxima começa na segunda." />}

        {state.started && (
          <Card>
            <Text variant="label" tone="primary">
              DICA DA SEMANA {week.week} · {week.tipTitle.toUpperCase()}
            </Text>
            <Text variant="body" style={styles.hint}>
              {week.tip}
            </Text>
            {tipRead ? (
              <Text variant="caption" style={{ color: colors.success, fontWeight: '700' }}>
                ✓ Dica lida
              </Text>
            ) : (
              <Button
                title="Marcar como lida"
                variant="secondary"
                onPress={() => {
                  setTipRead(true);
                  markTipRead(tipWeek);
                }}
              />
            )}
            <Pressable onPress={() => nav.navigate('RunLearn')} style={styles.learn} hitSlop={8}>
              <Text variant="label" tone="primary">
                Quer saber mais? Aprender corrida ›
              </Text>
            </Pressable>
          </Card>
        )}

        {state.started && next && (
          <>
            <Text variant="label" tone="muted" style={styles.sub}>
              Semana do programa
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
              {state.week > 1 && <Chip label={`Voltar para ${state.week - 1}`} selected={shownWeek === state.week - 1} onPress={() => setViewWeek(state.week - 1)} />}
              <Chip label={`Semana ${state.week} (atual)`} selected={shownWeek === state.week} onPress={() => setViewWeek(null)} />
              {state.week < RUN_PROGRAM_WEEKS && <Chip label={`Avançar para ${state.week + 1}`} selected={shownWeek === state.week + 1} onPress={() => setViewWeek(state.week + 1)} />}
            </ScrollView>
          </>
        )}

        <Button title="Registrar corrida" variant="secondary" onPress={() => nav.navigate('RunForm')} style={styles.gap} />
        <ListRow icon="book-outline" title="Aprender corrida" detail="Pisada, canela, tênis, calor e mais" onPress={() => nav.navigate('RunLearn')} />
        <ListRow icon="time-outline" title="Histórico de corridas" detail="Todas as corridas e o resumo da semana" onPress={() => nav.navigate('RunHistory')} />
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  list: { marginVertical: spacing.md, gap: 4 },
  center: { textAlign: 'center', marginTop: spacing.sm },
  hint: { marginVertical: spacing.sm },
  sub: { marginBottom: spacing.sm },
  chips: { flexGrow: 0, marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },
  end: { height: spacing.xl },
  learn: { minHeight: 44, justifyContent: 'center', marginTop: spacing.xs },
});
