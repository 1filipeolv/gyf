import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Banner from '../components/Banner';
import Button from '../components/Button';
import Card from '../components/Card';
import ScreenContainer from '../components/ScreenContainer';
import Text from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { getOne, getProfile } from '../services/db';
import { removeRun } from '../services/runs';
import { listShoes } from '../services/shoes';
import { getLatestWeightKg } from '../services/weights';
import { RootStackParamList } from '../navigation/types';
import { Run, Shoe, UserProfile } from '../types';
import { formatDateBR } from '../utils/date';
import { fmtSec, painNotice, rpeLegend, runSummary } from '../utils/runUi';
import { toast } from '../utils/toast';
import { spacing } from '../theme';

export default function RunDetailScreen() {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { runId } = useRoute<RouteProp<RootStackParamList, 'RunDetail'>>().params;
  const [run, setRun] = useState<Run | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [shoes, setShoes] = useState<Shoe[]>([]);
  const [weightKg, setWeightKg] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let alive = true;
      (async () => {
        const [r, p, s, w] = await Promise.all([
          getOne<Run>(user.uid, 'runs', runId).catch(() => null),
          getProfile(user.uid).catch(() => null),
          listShoes(user.uid).catch(() => [] as Shoe[]),
          getLatestWeightKg(user.uid).catch(() => null),
        ]);
        if (!alive) return;
        setRun(r);
        setProfile(p);
        setShoes(s);
        setWeightKg(w);
      })();
      return () => {
        alive = false;
      };
    }, [user, runId])
  );

  const remove = () =>
    Alert.alert('Excluir corrida?', 'Essa corrida sai do histórico e das calorias do dia.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          if (!user) return;
          try {
            await removeRun(user.uid, runId);
            toast.success('Corrida excluída');
            nav.goBack();
          } catch {
            toast.error('Não foi possível excluir.');
          }
        },
      },
    ]);

  if (!run) {
    return (
      <ScreenContainer title="" stack>
        <Text variant="body" tone="muted">
          Carregando...
        </Text>
      </ScreenContainer>
    );
  }

  const sm = runSummary(run, weightKg, profile?.birthDate, profile?.runHrMax);
  const notice = painNotice(run.shinPain ?? 0);
  const shoe = shoes.find((s) => s.id === run.shoeId);
  const rows: [string, string][] = [
    ['Distância', `${String(run.distanceKm).replace('.', ',')} km`],
    ['Duração', fmtSec(run.durationSec)],
    ...(sm.pace ? ([['Ritmo médio', sm.pace]] as [string, string][]) : []),
    ['Esforço', `${run.rpe} de 10 · ${rpeLegend(run.rpe)}`],
    ...(run.avgHr ? ([['FC média', `${run.avgHr}${sm.zone ? ` · zona ${sm.zone.zone}` : ''}`]] as [string, string][]) : []),
    ...(run.maxHr ? ([['FC máxima', String(run.maxHr)]] as [string, string][]) : []),
    ...(sm.est ? ([['Kcal estimada', `${sm.est.kcal} (faixa ${sm.est.low} a ${sm.est.high})`]] as [string, string][]) : []),
    ...(sm.watch !== null ? ([['Kcal do relógio', String(sm.watch)]] as [string, string][]) : []),
    ...(run.shinPain !== undefined ? ([['Dor na canela', `${run.shinPain} de 10`]] as [string, string][]) : []),
    ...(shoe ? ([['Tênis', shoe.name]] as [string, string][]) : []),
  ];

  return (
    <ScreenContainer title="" stack>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text variant="title">{formatDateBR(run.date)}</Text>
        {run.programWeek && (
          <Text variant="caption" tone="muted">
            Semana {run.programWeek}
            {run.programSession ? `, sessão ${run.programSession}` : ''}
          </Text>
        )}
        <Card style={styles.card}>
          {rows.map(([k, v]) => (
            <View key={k} style={styles.kv}>
              <Text variant="body" tone="muted">
                {k}
              </Text>
              <Text variant="body" style={styles.bold}>
                {v}
              </Text>
            </View>
          ))}
        </Card>
        {!!run.notes && (
          <Card>
            <Text variant="label" tone="muted">
              Observações
            </Text>
            <Text variant="body">{run.notes}</Text>
          </Card>
        )}
        {notice && <Banner kind={notice.kind === 'warning' ? 'warning' : 'info'} text={notice.text} />}
        <View style={styles.row}>
          <Button title="Editar" variant="secondary" onPress={() => nav.navigate('RunForm', { runId })} style={styles.flex} />
          <Button title="Excluir" variant="danger" onPress={remove} style={styles.flex} />
        </View>
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { marginTop: spacing.md },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm },
  bold: { fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  row: { flexDirection: 'row', gap: spacing.sm },
  end: { height: spacing.xl },
});
