import React, { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import Button from '../components/Button';
import Card from '../components/Card';
import ScreenContainer from '../components/ScreenContainer';
import Text from '../components/Text';
import { RootStackParamList } from '../navigation/types';
import { useNow } from '../hooks/useNow';
import { getProgramWeek } from '../utils/running';
import { describeSteps, fmtSec, guidedPosition, mmss, verb } from '../utils/runUi';
import { haptic } from '../utils/haptics';
import { colors, radius, spacing, tints } from '../theme';

export default function RunGuidedScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'RunGuided'>>();
  const session = getProgramWeek(params.week).sessions[params.session - 1] ?? getProgramWeek(params.week).sessions[0];
  const steps = session.steps;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [pausedTotal, setPausedTotal] = useState(0);
  useNow(startedAt !== null && pausedAt === null);
  const lastIndex = useRef<number | null>(null);
  const finished = useRef(false);

  useEffect(() => {
    activateKeepAwakeAsync('run').catch(() => {});
    return () => {
      deactivateKeepAwake('run').catch(() => {});
      Vibration.cancel();
    };
  }, []);

  const elapsedMs = startedAt === null ? 0 : (pausedAt ?? Date.now()) - startedAt - pausedTotal;
  const pos = guidedPosition(steps, elapsedMs);
  const step = steps[pos.index];

  useEffect(() => {
    if (startedAt === null) return;
    if (lastIndex.current !== null && lastIndex.current !== pos.index && !pos.done) {
      Vibration.vibrate(step.kind === 'run' ? [0, 350, 120, 350] : [0, 600]);
      haptic.medium();
    }
    lastIndex.current = pos.index;
  }, [pos.index, startedAt]);

  const toForm = (durationSec: number) => nav.replace('RunForm', { durationSec: Math.round(durationSec), week: params.week, session: params.session });

  useEffect(() => {
    if (!pos.done || finished.current || startedAt === null) return;
    finished.current = true;
    Vibration.vibrate([0, 400, 150, 400, 150, 400]);
    haptic.success();
    toForm(pos.totalSec);
  }, [pos.done]);

  const togglePause = () => {
    const now = Date.now();
    if (pausedAt === null) setPausedAt(now);
    else {
      setPausedTotal((t) => t + (now - pausedAt));
      setPausedAt(null);
    }
  };

  const end = () =>
    Alert.alert('Encerrar a sessão?', 'Você pode registrar a corrida com o tempo até agora ou sair sem registrar.', [
      { text: 'Continuar', style: 'cancel' },
      { text: 'Sair sem registrar', style: 'destructive', onPress: () => nav.goBack() },
      { text: 'Registrar', onPress: () => toForm(Math.max(60, pos.elapsedSec)) },
    ]);

  if (startedAt === null) {
    return (
      <ScreenContainer title="" stack>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text variant="title">Semana {params.week}, sessão {params.session}</Text>
          <Text variant="body" tone="muted" style={styles.gap}>
            Quando começar a andar, toque em Começar. O app avisa cada troca com vibração e a tela fica ligada.
          </Text>
          <Card>
            {describeSteps(steps).map((t, i) => (
              <Text key={i} variant="body" tone="muted">
                {t}
              </Text>
            ))}
          </Card>
          <Text variant="caption" tone="muted" style={styles.gap}>
            Você segue correndo com o relógio e o Strava; o app só guia os tempos.
          </Text>
          <Button title="Começar" size="xl" onPress={() => setStartedAt(Date.now())} />
        </ScrollView>
      </ScreenContainer>
    );
  }

  const run = step.kind === 'run';
  const nextStep = steps[pos.index + 1];
  return (
    <ScreenContainer title="" stack>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text variant="caption" tone="muted" style={styles.center}>
          Semana {params.week}, sessão {params.session} · etapa {pos.index + 1} de {steps.length}
        </Text>
        <View style={styles.stageWrap}>
          <View style={[styles.stage, run ? styles.run : styles.walk]}>
            <Text variant="title" style={styles.stageText}>
              {verb(step).toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.big} accessibilityLabel={`Faltam ${fmtSec(pos.stepLeftSec)}`}>
          {mmss(pos.stepLeftSec)}
        </Text>
        <Text variant="caption" tone="muted" style={styles.center}>
          {pausedAt !== null ? 'Pausado' : 'faltam nesta etapa'}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.min(100, (pos.elapsedSec / pos.totalSec) * 100)}%` }]} />
        </View>
        <View style={styles.between}>
          <Text variant="caption" tone="muted">
            {mmss(pos.elapsedSec)} de {mmss(pos.totalSec)}
          </Text>
          <Text variant="caption" tone="muted">
            Corrida feita: {fmtSec(pos.runDoneSec)}
          </Text>
        </View>
        <Card style={styles.next}>
          <Text variant="caption" tone="muted">
            Depois
          </Text>
          <Text variant="subtitle">{nextStep ? `${verb(nextStep)[0].toUpperCase()}${verb(nextStep).slice(1)} ${fmtSec(nextStep.sec)}` : 'Fim da sessão'}</Text>
        </Card>
        <View style={styles.row}>
          <Button title={pausedAt === null ? 'Pausar' : 'Retomar'} variant="secondary" onPress={togglePause} style={styles.flex} />
          <Button title="Encerrar" variant="ghost" onPress={end} style={styles.flex} />
        </View>
        <Text variant="caption" tone="muted" style={styles.center}>
          Tela sempre ligada. Vibra a cada troca.
        </Text>
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginVertical: spacing.md },
  center: { textAlign: 'center' },
  stageWrap: { alignItems: 'center', marginTop: spacing.md },
  stage: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  run: { backgroundColor: tints.primaryStrong, borderColor: colors.primary },
  walk: { backgroundColor: tints.success, borderColor: colors.success },
  stageText: { letterSpacing: 1 },
  big: { color: colors.text, fontSize: 104, lineHeight: 112, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden', marginTop: spacing.lg },
  fill: { height: '100%', backgroundColor: colors.primary },
  between: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  next: { marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  end: { height: spacing.xl },
});
