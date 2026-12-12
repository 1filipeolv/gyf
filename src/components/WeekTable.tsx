import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from './Text';
import { Goal } from '../types';
import { deltaTone, WeekRow } from '../utils/evolution';
import { colors, radius, spacing } from '../theme';

const HEAD_H = 40;
const ROW_H = 52;
const FIRST_W = 76;

const num = (v: number | null, d = 0) => (v === null ? '—' : v.toFixed(d).replace('.', ','));
const sg = (v: number | null, d = 1) => (v === null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d).replace('.', ',')}`);
const big = (v: number | null) => (v === null ? '—' : Math.round(v).toLocaleString('pt-BR'));
const dm = (key: string) => `${key.slice(8)}/${key.slice(5, 7)}`;

type Col = { key: string; label: string; w: number; get: (r: WeekRow) => string; tone?: (r: WeekRow, goal?: Goal) => 'good' | 'bad' | 'neutral' };

export const WEEK_COLS: Col[] = [
  { key: 'peso', label: 'Peso (kg)', w: 84, get: (r) => num(r.weightKg, 1) },
  { key: 'var', label: 'Var. (kg)', w: 76, get: (r) => sg(r.weightDelta), tone: (r, g) => deltaTone('weight', r.weightDelta, g) },
  { key: 'cintura', label: 'Cintura (cm)', w: 92, get: (r) => num(r.waistCm, 1) },
  { key: 'abdomen', label: 'Abdômen (cm)', w: 100, get: (r) => num(r.abdomenCm, 1) },
  { key: 'quadril', label: 'Quadril (cm)', w: 92, get: (r) => num(r.hipsCm, 1) },
  { key: 'treinos', label: 'Treinos', w: 76, get: (r) => `${r.trainDays}/${r.target}` },
  { key: 'volume', label: 'Volume (kg)', w: 92, get: (r) => big(r.volumeKg) },
  { key: 'kcal', label: 'Kcal média', w: 84, get: (r) => big(r.kcalAvg) },
  { key: 'saldo', label: 'Saldo kcal', w: 84, get: (r) => (r.kcalSaldo === null ? '—' : sg(r.kcalSaldo, 0)) },
  { key: 'prot', label: 'Proteína (g)', w: 92, get: (r) => big(r.proteinAvg) },
  { key: 'passos', label: 'Passos', w: 76, get: (r) => big(r.stepsAvg) },
  { key: 'sono', label: 'Sono (h)', w: 76, get: (r) => num(r.sleepAvg, 1) },
  { key: 'corridakm', label: 'Corrida (km)', w: 96, get: (r) => num(r.runKm, 1) },
  { key: 'corridamin', label: 'Corrida (min)', w: 100, get: (r) => big(r.runMin) },
];

type Props = { rows: WeekRow[]; goal?: Goal; onPressRow: (r: WeekRow) => void };

export default function WeekTable({ rows, goal, onPressRow }: Props) {
  const toneColor = (t: 'good' | 'bad' | 'neutral') => (t === 'good' ? colors.success : t === 'bad' ? colors.danger : colors.text);

  return (
    <View style={styles.wrap}>
      <View style={styles.fixed}>
        <View style={[styles.head, { width: FIRST_W }]}>
          <Text variant="caption" tone="muted" style={styles.bold}>
            Semana
          </Text>
        </View>
        {rows.map((r) => (
          <Pressable key={r.start} onPress={() => onPressRow(r)} style={[styles.row, styles.firstCell, { width: FIRST_W }]} accessibilityLabel={`Semana de ${dm(r.start)}`}>
            <Text variant="label">{dm(r.start)}</Text>
            {r.isCurrent && (
              <Text variant="caption" tone="primary">
                atual
              </Text>
            )}
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          <View style={styles.headRow}>
            {WEEK_COLS.map((c) => (
              <View key={c.key} style={[styles.head, { width: c.w }]}>
                <Text variant="caption" tone="muted" style={styles.bold} numberOfLines={2}>
                  {c.label}
                </Text>
              </View>
            ))}
          </View>
          {rows.map((r) => (
            <Pressable key={r.start} onPress={() => onPressRow(r)} style={styles.dataRow}>
              {WEEK_COLS.map((c) => {
                const v = c.get(r);
                return (
                  <View key={c.key} style={[styles.cell, { width: c.w }]}>
                    <Text variant="body" tone={v === '—' ? 'muted' : 'text'} style={c.tone && v !== '—' ? { color: toneColor(c.tone(r, goal)) } : undefined}>
                      {v}
                    </Text>
                  </View>
                );
              })}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  fixed: { borderRightWidth: 1, borderRightColor: colors.border, backgroundColor: colors.card },
  headRow: { flexDirection: 'row' },
  head: { height: HEAD_H, justifyContent: 'center', paddingHorizontal: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  bold: { fontWeight: '700' },
  row: { height: ROW_H, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  firstCell: { paddingHorizontal: spacing.sm },
  dataRow: { flexDirection: 'row', height: ROW_H, borderBottomWidth: 1, borderBottomColor: colors.border },
  cell: { justifyContent: 'center', paddingHorizontal: spacing.sm },
});
