import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import BarChart from '../components/BarChart';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import Text from '../components/Text';
import { useDashboard } from '../hooks/useDashboard';
import { addDays, toDateKey } from '../utils/date';
import { colors, spacing } from '../theme';

const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');
const avg = (vals: number[]) => (vals.length ? n0(vals.reduce((a, b) => a + b, 0) / vals.length) : '—');

export default function NutritionScreen() {
  const { dailyLogs } = useDashboard();
  const today = toDateKey();

  const series = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = addDays(today, -13 + i);
        const l = dailyLogs.find((x) => x.date === d);
        return { label: d.slice(8), kcal: l?.kcal ?? 0, protein: l?.proteinG ?? 0 };
      }),
    [dailyLogs, today]
  );
  const kcalDays = series.filter((s) => s.kcal);
  const protDays = series.filter((s) => s.protein);

  if (!kcalDays.length && !protDays.length)
    return (
      <View style={styles.wrap}>
        <EmptyState icon="restaurant-outline" title="Sem lançamentos nos últimos 14 dias" hint="Lance as calorias do dia na aba Alimentação e os gráficos aparecem aqui." />
      </View>
    );

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      <Text variant="body" tone="muted" style={styles.intro}>
        Últimos 14 dias. Dias sem lançamento aparecem vazios e não entram na média.
      </Text>
      <Card>
        <Text variant="subtitle">Calorias</Text>
        <Text variant="caption" tone="muted" style={styles.sub}>
          Média {avg(kcalDays.map((s) => s.kcal))} kcal · {kcalDays.length} de 14 dias lançados
        </Text>
        <BarChart data={series.map((s) => ({ label: s.label, value: s.kcal }))} format={(v) => String(Math.round(v))} />
      </Card>
      <Card>
        <Text variant="subtitle">Proteína (g)</Text>
        <Text variant="caption" tone="muted" style={styles.sub}>
          Média {avg(protDays.map((s) => s.protein))} g · {protDays.length} de 14 dias lançados
        </Text>
        <BarChart data={series.map((s) => ({ label: s.label, value: s.protein }))} format={(v) => String(Math.round(v))} />
      </Card>
      <View style={styles.end} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md },
  intro: { marginBottom: spacing.md },
  sub: { marginBottom: spacing.sm },
  end: { height: spacing.xl },
});
