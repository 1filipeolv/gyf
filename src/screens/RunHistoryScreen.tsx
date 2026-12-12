import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Card from '../components/Card';
import ListRow from '../components/ListRow';
import ScreenContainer from '../components/ScreenContainer';
import Text from '../components/Text';
import { useRunData } from '../hooks/useRunData';
import { RootStackParamList } from '../navigation/types';
import { formatDateBR, fromDateKey, toDateKey } from '../utils/date';
import { weekStartKey } from '../utils/foodStatus';
import { paceLabel, weeklyVolume } from '../utils/running';
import { fmtSec } from '../utils/runUi';
import { colors, spacing } from '../theme';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function RunHistoryScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { runs, loaded } = useRunData();
  const sorted = useMemo(() => [...runs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt), [runs]);
  const week = useMemo(() => weeklyVolume(runs, weekStartKey(toDateKey())), [runs]);

  return (
    <ScreenContainer title="" stack>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Card variant="highlight">
          <Text variant="label" tone="primary">
            ESTA SEMANA
          </Text>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text variant="title">{week.km.toFixed(1).replace('.', ',')} km</Text>
              <Text variant="caption" tone="muted">
                distância
              </Text>
            </View>
            <View style={styles.stat}>
              <Text variant="title">{fmtSec(week.sec)}</Text>
              <Text variant="caption" tone="muted">
                tempo
              </Text>
            </View>
            <View style={styles.stat}>
              <Text variant="title">{week.sessions}</Text>
              <Text variant="caption" tone="muted">
                corridas
              </Text>
            </View>
          </View>
        </Card>
        {loaded && sorted.length === 0 && (
          <Text variant="body" tone="muted" style={styles.empty}>
            Nenhuma corrida registrada ainda.
          </Text>
        )}
        {sorted.map((r) => {
          const pain = r.shinPain;
          const tone = pain === undefined ? colors.muted : pain >= 5 ? colors.danger : pain >= 3 ? colors.warning : colors.success;
          return (
            <ListRow
              key={r.id}
              title={`${WEEKDAYS[fromDateKey(r.date).getDay()]}, ${formatDateBR(r.date).slice(0, 5)} · ${String(r.distanceKm).replace('.', ',')} km`}
              detail={`${fmtSec(r.durationSec)} · ${paceLabel(r.durationSec, r.distanceKm) ?? '-'} · esforço ${r.rpe}`}
              onPress={() => nav.navigate('RunDetail', { runId: r.id })}
              right={
                pain !== undefined ? (
                  <Text variant="caption" style={{ color: tone, fontWeight: '700' }}>
                    canela {pain}
                  </Text>
                ) : undefined
              }
            />
          );
        })}
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stat: { flex: 1, alignItems: 'center' },
  empty: { textAlign: 'center', marginVertical: spacing.lg },
  end: { height: spacing.xl },
});
