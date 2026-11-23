import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Button from './Button';
import Chips from './Chips';
import Input from './Input';
import LineChart from './LineChart';
import ProgressBar from './ProgressBar';
import Text from './Text';
import { ACTIVITY_LABELS } from '../constants/activities';
import { SITE_LABELS } from '../constants/measurements';
import { photoUri } from '../services/photos';
import { Activity, BodyWeight, Measurement, PhotoAngle, ProgressPhoto, Workout } from '../types';
import { buildDayMap } from '../utils/calendar';
import { addDays, dayNumber, formatDateBR, fromDateKey, toDateKey } from '../utils/date';
import { FatLost, FatResult, Milestone, MeasureDiff, comparePeriods, ExerciseOption, StrengthPoint, StrengthSummary, WeightProgress } from '../utils/progress';
import { Pt } from '../utils/trend';
import { colors, radius, spacing } from '../theme';

const f1 = (v: number) => v.toFixed(1).replace('.', ',');
const sg = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d).replace('.', ',')}`;

function Kpi({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={s.kpi}>
      <Text variant="title" style={color ? { color } : undefined}>
        {value}
      </Text>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  );
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={s.row}>
      <Text variant="body" tone="muted" style={s.flex}>
        {label}
      </Text>
      <Text variant="body" style={color ? { color } : undefined}>
        {value}
      </Text>
    </View>
  );
}

export function ProgressBody({ p }: { p: WeightProgress }) {
  return (
    <View>
      <View style={s.kpis}>
        <Kpi label="Início kg" value={f1(p.startKg)} />
        <Kpi label="Agora kg" value={f1(p.currentKg)} />
        <Kpi label="Meta kg" value={p.targetKg === null ? '—' : f1(p.targetKg)} />
      </View>
      {p.pctDone !== null && <ProgressBar progress={p.pctDone} valueText={`${Math.round(p.pctDone * 100)}%`} />}
      <Text variant="caption" tone="muted" style={s.gap}>
        {p.ratePerWeek === null
          ? 'Ritmo: precisa de peso em mais dias das últimas 4 semanas.'
          : `Ritmo: ${sg(p.ratePerWeek, 2)} kg por semana.`}
        {p.etaDate ? ` No ritmo atual, chega à meta em cerca de ${p.etaWeeks} semanas (${formatDateBR(p.etaDate)}).` : ''}
      </Text>
    </View>
  );
}

export function WeightBody({ weights, target }: { weights: BodyWeight[]; target?: number }) {
  const raw: Pt[] = useMemo(() => [...weights].sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ x: fromDateKey(w.date).getTime(), y: w.weightKg })), [weights]);
  const trend: Pt[] = useMemo(() => {
    const out: Pt[] = [];
    raw.forEach((p, i) => {
      const win = raw.slice(Math.max(0, i - 6), i + 1);
      out.push({ x: p.x, y: win.reduce((a, b) => a + b.y, 0) / win.length });
    });
    return out;
  }, [raw]);
  if (raw.length < 2) return <Text variant="body" tone="muted">Registre o peso em pelo menos 2 dias.</Text>;
  return (
    <View>
      <LineChart raw={raw} trend={trend} target={target} />
      <Text variant="caption" tone="muted" style={s.gap}>
        Pontos: cada pesagem. Linha roxa: média móvel de 7 registros{target ? '. Linha verde: sua meta' : ''}.
      </Text>
    </View>
  );
}

type FatProps = { res: FatResult; lost: FatLost | null; onMeasures: () => void; onScale: () => void };

export function BodyFatBody({ res, lost, onMeasures, onScale }: FatProps) {
  return (
    <View>
      {res.ok ? (
        <>
          <View style={s.kpis}>
            <Kpi label="Gordura" value={`${Math.round(res.est.pct)}%`} />
            <Kpi label="Massa gorda" value={`${f1(res.est.fatKg)} kg`} />
            <Kpi label="Massa magra" value={`${f1(res.est.leanKg)} kg`} />
          </View>
          <Row label="Faixa provável" value={`${Math.round(res.est.low)}% a ${Math.round(res.est.high)}%`} />
          <Row label="Massa gorda na faixa" value={`${f1(res.est.fatKgLow)} a ${f1(res.est.fatKgHigh)} kg`} />
          {lost && res.est.source === 'formula' && (
            <Row label="Gordura perdida desde o início" value={lost.high <= 0 ? 'sem perda estimada' : `${f1(lost.low)} a ${f1(lost.high)} kg`} color={colors.success} />
          )}
          <Text variant="caption" tone="warning" style={s.gap}>
            {res.est.source === 'scale'
              ? 'Valor digitado da balança de bioimpedância. Esse tipo de balança também erra alguns pontos percentuais e varia com a hidratação.'
              : 'Estimativa pela fórmula da Marinha dos EUA (pescoço, cintura e altura). A margem de erro é de alguns pontos percentuais. Use só para ver a tendência.'}
          </Text>
        </>
      ) : (
        <Text variant="body" tone="muted">
          Para estimar a gordura falta: {res.missing.join(', ')}. Meça no próximo check-in; sem esses dados o app não mostra número.
        </Text>
      )}
      <View style={s.btns}>
        <Button title="Fazer medidas" variant="secondary" style={s.flex} onPress={onMeasures} />
        <Button title="Informar % da balança" variant="ghost" style={s.flex} onPress={onScale} />
      </View>
    </View>
  );
}

type StrengthProps = {
  options: ExerciseOption[];
  selected: string;
  onSelect: (id: string) => void;
  series: StrengthPoint[];
  summary: StrengthSummary | null;
};

export function StrengthBody({ options, selected, onSelect, series, summary }: StrengthProps) {
  const pts: Pt[] = series.map((p) => ({ x: fromDateKey(p.date).getTime(), y: p.e1rm }));
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Chips options={options.slice(0, 15).map((o) => ({ key: o.id, label: o.name }))} value={selected} onChange={onSelect} />
      </ScrollView>
      {summary && (
        <>
          {pts.length >= 2 ? <LineChart raw={pts} trend={pts} height={170} /> : <Text variant="caption" tone="muted" style={s.gap}>Faça este exercício em mais um treino para ver o gráfico.</Text>}
          <View style={s.kpis}>
            <Kpi label="Máx. p/ 1 rep (est.)" value={`${f1(summary.best1RM)} kg`} />
            <Kpi label="Melhor carga" value={`${summary.bestWeight} kg`} />
            <Kpi label="Desde o início" value={summary.changePct === null ? '—' : `${sg(summary.changePct)}%`} color={summary.changePct && summary.changePct > 0 ? colors.success : undefined} />
          </View>
          <Text variant="caption" tone="muted" style={s.gap}>
            Máximo para 1 repetição estimado pela fórmula de Epley (até 12 repetições por série). Recordes dos últimos 30 dias:{' '}
            {summary.recentPRs.length ? summary.recentPRs.map((r) => `${r.weightKg} kg x ${r.reps} (${formatDateBR(r.date)})`).join(' · ') : 'nenhum'}.
          </Text>
        </>
      )}
    </View>
  );
}

const ANGLES: { key: PhotoAngle; label: string }[] = [
  { key: 'front', label: 'Frente' },
  { key: 'side', label: 'Lado' },
  { key: 'back', label: 'Costas' },
];

export function PhotosBody({ photos, firstDate }: { photos: ProgressPhoto[]; firstDate: string }) {
  const [angle, setAngle] = useState<PhotoAngle>('front');
  const list = useMemo(() => photos.filter((p) => p.angle === angle).sort((a, b) => a.date.localeCompare(b.date)), [photos, angle]);
  const [pick, setPick] = useState<{ a?: string; b?: string }>({});
  const a = list.find((p) => p.id === pick.a) ?? list[0];
  const b = list.find((p) => p.id === pick.b) ?? list[list.length - 1];
  const cap = (p?: ProgressPhoto, today?: boolean) => (p ? `${today && p.date === list[list.length - 1]?.date ? 'Foto de hoje' : `Foto do Dia ${dayNumber(p.date, firstDate)}`}` : '');
  return (
    <View>
      <Chips options={ANGLES} value={angle} onChange={(k) => { setAngle(k); setPick({}); }} />
      {list.length < 2 ? (
        <Text variant="body" tone="muted" style={s.gap}>Precisa de pelo menos 2 fotos desse ângulo.</Text>
      ) : (
        <>
          <View style={s.pair}>
            {[a, b].map((p, i) => (
              <View key={i} style={s.flex}>
                {p && <Image source={{ uri: photoUri(p) }} style={s.img} contentFit="cover" />}
                <Text variant="label" style={s.cap}>
                  {i === 0 ? (a?.date === firstDate ? `Foto do Dia 1` : cap(a)) : cap(b, true)}
                </Text>
                <Text variant="caption" tone="muted" style={s.cap}>
                  {p ? `${formatDateBR(p.date)}${p.weightKg ? ` · ${f1(p.weightKg)} kg` : ''}` : ''}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="caption" tone="muted" style={s.gap}>Linha do tempo: toque para trocar a foto da esquerda, segure para trocar a da direita.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {list.map((p) => (
              <Pressable key={p.id} onPress={() => setPick({ ...pick, a: p.id })} onLongPress={() => setPick({ ...pick, b: p.id })} style={s.thumbWrap}>
                <Image source={{ uri: photoUri(p) }} style={[s.thumb, (p.id === a?.id || p.id === b?.id) && s.thumbOn]} contentFit="cover" />
                <Text variant="caption" tone="muted">Dia {dayNumber(p.date, firstDate)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );
}

type FreqProps = { workouts: Workout[]; activities: Activity[]; weekCount: number; weekTarget: number; streak: number };

export function FrequencyBody({ workouts, activities, weekCount, weekTarget, streak }: FreqProps) {
  const today = toDateKey();
  const [off, setOff] = useState(0);
  const map = useMemo(() => buildDayMap(workouts, [], activities), [workouts, activities]);
  const base = fromDateKey(today);
  const ref = new Date(base.getFullYear(), base.getMonth() + off, 1);
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  const lead = (ref.getDay() + 6) % 7;
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const key = (d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const title = ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return (
    <View>
      <View style={s.nav}>
        <Pressable onPress={() => setOff(off - 1)} style={s.navBtn}><Text variant="title">‹</Text></Pressable>
        <Text variant="label" style={s.navTitle}>{title}</Text>
        <Pressable onPress={() => setOff(Math.min(0, off + 1))} disabled={off === 0} style={[s.navBtn, off === 0 && s.off]}><Text variant="title">›</Text></Pressable>
      </View>
      <View style={s.grid}>
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
          <Text key={i} variant="caption" tone="muted" style={s.cellHead}>{d}</Text>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <View key={i} style={s.cell} />;
          const info = map.get(key(d));
          const w = info?.workouts[0];
          const act = info?.activities[0];
          return (
            <View key={i} style={[s.cell, s.cellFull, w ? s.cellW : act ? s.cellA : null]}>
              <Text variant="caption" tone="muted">{d}</Text>
              {(w || act) && <Text style={s.cellTxt} numberOfLines={2}>{w ? w.name : ACTIVITY_LABELS[act!.type]}</Text>}
            </View>
          );
        })}
      </View>
      <Text variant="caption" tone="muted" style={s.gap}>Roxo = treino · verde = outra atividade.</Text>
      <Row label="Treinos nesta semana" value={`${weekCount} de ${weekTarget}`} />
      <Row label="Semanas seguidas na meta" value={String(streak)} />
    </View>
  );
}

export function MeasuresBody({ diffs }: { diffs: MeasureDiff[] }) {
  if (!diffs.length) return <Text variant="body" tone="muted">Nenhuma medida registrada ainda.</Text>;
  return (
    <View>
      <View style={s.row}>
        <Text variant="caption" tone="muted" style={s.flex}>Medida (cm)</Text>
        <Text variant="caption" tone="muted" style={s.col}>Antes</Text>
        <Text variant="caption" tone="muted" style={s.col}>Agora</Text>
        <Text variant="caption" tone="muted" style={s.col}>Dif.</Text>
      </View>
      {diffs.map((d) => (
        <View key={d.site} style={s.row}>
          <Text variant="body" style={s.flex}>{SITE_LABELS[d.site]}</Text>
          <Text variant="body" tone="muted" style={s.col}>{f1(d.first)}</Text>
          <Text variant="body" style={s.col}>{f1(d.last)}</Text>
          <Text variant="body" tone={d.diff === 0 ? 'muted' : 'text'} style={s.col}>{d.firstDate === d.lastDate ? '—' : sg(d.diff)}</Text>
        </View>
      ))}
    </View>
  );
}

export function MilestonesBody({ list }: { list: Milestone[] }) {
  return (
    <View>
      {list.map((m) => (
        <View key={m.key} style={s.row}>
          <Text variant="body" style={{ color: m.done ? colors.success : colors.muted }}>{m.done ? '✓  ' : '○  '}</Text>
          <View style={s.flex}>
            <Text variant="body" tone={m.done ? 'text' : 'muted'}>{m.title}</Text>
            <Text variant="caption" tone="muted">{m.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

type CmpProps = { weights: BodyWeight[]; measurements: Measurement[]; workouts: Workout[]; firstDate: string };
const isKey = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(fromDateKey(v).getTime());

export function CompareBody({ weights, measurements, workouts, firstDate }: CmpProps) {
  const today = toDateKey();
  const [from, setFrom] = useState(addDays(today, -30));
  const [to, setTo] = useState(today);
  const ok = isKey(from) && isKey(to) && from < to;
  const r = useMemo(() => (ok ? comparePeriods(from, to, weights, measurements, workouts) : null), [ok, from, to, weights, measurements, workouts]);
  const presets = [
    { key: '30', label: 'Último mês' },
    { key: '90', label: '3 meses' },
    { key: 'all', label: 'Desde o início' },
  ];
  const preset = (k: string) => {
    setTo(today);
    setFrom(k === 'all' ? firstDate : addDays(today, -Number(k)));
  };
  return (
    <View>
      <Chips options={presets} value="" onChange={preset} />
      <View style={s.btns}>
        <View style={s.flex}><Input label="De (AAAA-MM-DD)" value={from} onChangeText={setFrom} placeholder="2026-01-01" autoCapitalize="none" /></View>
        <View style={s.flex}><Input label="Até (AAAA-MM-DD)" value={to} onChangeText={setTo} placeholder={today} autoCapitalize="none" /></View>
      </View>
      {!r ? (
        <Text variant="caption" tone="muted">Use datas válidas, com a primeira antes da segunda.</Text>
      ) : (
        <View>
          <Row label="Peso" value={r.weightDiff === null ? '—' : `${r.weightFrom && f1(r.weightFrom)} → ${r.weightTo && f1(r.weightTo)} kg (${sg(r.weightDiff)})`} />
          {r.sites.map((x) => (
            <Row key={x.site} label={SITE_LABELS[x.site]} value={`${f1(x.from)} → ${f1(x.to)} cm (${sg(x.diff)})`} />
          ))}
          <Row label="Treinos no período" value={String(r.workouts)} />
          {r.weightDiff === null && !r.sites.length && <Text variant="caption" tone="muted">Sem peso ou medidas registrados antes dessas datas.</Text>}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginTop: spacing.sm },
  kpis: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  kpi: { flex: 1, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 40, gap: spacing.sm },
  col: { width: 62, textAlign: 'right' },
  btns: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  pair: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  img: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.md, backgroundColor: colors.card },
  cap: { textAlign: 'center' },
  thumbWrap: { marginRight: spacing.sm, alignItems: 'center' },
  thumb: { width: 64, height: 84, borderRadius: radius.sm, borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: colors.primary },
  nav: { flexDirection: 'row', alignItems: 'center' },
  navBtn: { width: 56, height: 48, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', textTransform: 'capitalize' },
  off: { opacity: 0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellHead: { width: '14.285%', textAlign: 'center', marginBottom: 2 },
  cell: { width: '14.285%', minHeight: 44, padding: 1 },
  cellFull: { borderRadius: radius.sm, borderWidth: 1, borderColor: 'transparent', padding: 2 },
  cellW: { backgroundColor: 'rgba(124,92,255,0.28)' },
  cellA: { backgroundColor: 'rgba(52,211,153,0.16)' },
  cellTxt: { color: colors.text, fontSize: 9, lineHeight: 11 },
});
