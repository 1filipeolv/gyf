import React from 'react';
import { StyleSheet, View } from 'react-native';
import BarChart from './BarChart';
import LineChart from './LineChart';
import ProgressBar from './ProgressBar';
import Text from './Text';
import { RunBlock } from '../utils/runEvolution';
import { fmtSec } from '../utils/runUi';
import { formatDateBR } from '../utils/date';
import { spacing } from '../theme';

const f1 = (v: number) => v.toFixed(1).replace('.', ',');

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kpi}>
      <Text variant="subtitle">{value}</Text>
      <Text variant="caption" tone="muted" style={styles.center}>
        {label}
      </Text>
    </View>
  );
}

export default function RunEvoBody({ b }: { b: RunBlock }) {
  if (!b.total && b.programWeek === null) {
    return (
      <Text variant="body" tone="muted">
        Comece o programa na aba Treino, em Corrida.
      </Text>
    );
  }
  const pts = (arr: number[]) => arr.map((y, i) => ({ x: i, y }));
  return (
    <View>
      {b.programWeek !== null && (
        <ProgressBar
          label="Progresso do programa"
          valueText={b.finished ? 'Concluído' : `Semana ${b.programWeek} de ${b.programWeeks} · ${b.sessionsThisWeek} de 3 corridas`}
          progress={b.finished ? 1 : b.programWeek / b.programWeeks}
        />
      )}
      <View style={styles.kpis}>
        <Kpi label="ritmo médio" value={b.avgPace ?? '—'} />
        <Kpi label="maior corrida" value={b.longest ? `${f1(b.longest.distanceKm)} km` : '—'} />
        <Kpi label="corridas" value={String(b.total)} />
      </View>
      {b.longest && (
        <Text variant="caption" tone="muted">
          Maior corrida: {fmtSec(b.longest.durationSec)} em {formatDateBR(b.longest.date)}.
        </Text>
      )}
      {!!b.weekly.length && (
        <>
          <Text variant="label" tone="muted" style={styles.sub}>
            Km por semana
          </Text>
          <BarChart data={b.weekly.map((w) => ({ label: `${w.start.slice(8)}/${w.start.slice(5, 7)}`, value: w.km }))} format={f1} />
        </>
      )}
      {b.hr.length >= 2 && (
        <>
          <Text variant="label" tone="muted" style={styles.sub}>
            FC média por sessão (bpm)
          </Text>
          <LineChart raw={pts(b.hr.map((h) => h.hr))} trend={pts(b.hr.map((h) => h.hr))} height={150} />
        </>
      )}
      {b.pain.length >= 2 && (
        <>
          <Text variant="label" tone="muted" style={styles.sub}>
            Dor na canela (0 a 10, linha em 3: repetir a semana)
          </Text>
          <LineChart raw={pts(b.pain.map((p) => p.pain))} trend={pts(b.pain.map((p) => p.pain))} height={150} target={3} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
  kpi: { flex: 1, alignItems: 'center' },
  center: { textAlign: 'center' },
  sub: { marginTop: spacing.md, marginBottom: spacing.xs },
});
