import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import BarChart from '../components/BarChart';
import Button from '../components/Button';
import Card from '../components/Card';
import CheckinBanner from '../components/CheckinBanner';
import Chips from '../components/Chips';
import EmptyState from '../components/EmptyState';
import EvoBlock from '../components/EvoBlock';
import { BodyFatBody, CompareBody, FrequencyBody, MeasuresBody, MilestonesBody, PhotosBody, ProgressBody, StrengthBody, WeightBody } from '../components/EvoBlocks';
import Input from '../components/Input';
import ProgramBanner from '../components/ProgramBanner';
import LineChart from '../components/LineChart';
import ListRow from '../components/ListRow';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import Tutorial from '../components/Tutorial';
import WeekTable from '../components/WeekTable';
import { AI_ENABLED } from '../constants/ai';
import { useDashboard } from '../hooks/useDashboard';
import { saveAnalysis } from '../services/analyses';
import { useAuth } from '../contexts/AuthContext';
import { useTargets } from '../hooks/useTargets';
import { shareCsv } from '../services/backup';
import { RootStackParamList } from '../navigation/types';
import { buildWeeks, compareLastWeeks, deltaTone, diff, evolutionCsv, Metric, Tone, WeekRow } from '../utils/evolution';
import { streakWeeks } from '../utils/dashboard';
import { weekSummary } from '../utils/balance';
import { geminiText } from '../utils/geminiSummary';
import { weeklyReading } from '../utils/weeklyReading';
import RunEvoBody from '../components/RunEvoBody';
import { runBlock } from '../utils/runEvolution';
import { programState } from '../utils/onboarding';
import { exerciseOptions, fatEstimate, fatLost, measureDiffs, milestones, strengthSeries, strengthSummary, weightProgress } from '../utils/progress';
import { countPRs } from '../utils/stats';
import { addDays, dayNumber, fromDateKey, toDateKey } from '../utils/date';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type ChartKey = 'peso' | 'kcal' | 'treinos' | 'volume';

const CHARTS: { key: ChartKey; label: string }[] = [
  { key: 'peso', label: 'Peso' },
  { key: 'kcal', label: 'Kcal' },
  { key: 'treinos', label: 'Treinos' },
  { key: 'volume', label: 'Volume' },
];

const num = (v: number | null, d = 0) => (v === null ? '—' : v.toFixed(d).replace('.', ','));
const big = (v: number | null) => (v === null ? '—' : Math.round(v).toLocaleString('pt-BR'));
const sg = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d).replace('.', ',')}`;
const dm = (key: string) => `${key.slice(8)}/${key.slice(5, 7)}`;
const toneColor = (t: Tone) => (t === 'good' ? colors.success : t === 'bad' ? colors.danger : colors.muted);

export default function EvolutionScreen() {
  const nav = useNavigation<Nav>();
  const dash = useDashboard();
  const target = useTargets(dash);
  const [chart, setChart] = useState<ChartKey>('peso');
  const [sel, setSel] = useState<WeekRow | null>(null);
  const [exporting, setExporting] = useState(false);
  const { user } = useAuth();
  const [exId, setExId] = useState('');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const { profile, workouts, weights, measurements, photos, activities, dailyLogs, runs, planTarget, loading } = dash;
  const weeklyTarget = planTarget ?? profile?.weeklyFrequencyTarget ?? 3;
  const goal = profile?.goal;

  const rows = useMemo(
    () =>
      buildWeeks({
        workouts,
        weights,
        measurements,
        dailyLogs,
        runs,
        weeklyTarget,
        kcalTarget: target?.kcal ?? null,
        today: toDateKey(),
      }),
    [workouts, weights, measurements, dailyLogs, runs, weeklyTarget, target]
  );
  const today = toDateKey();
  const cmp = useMemo(() => compareLastWeeks(rows), [rows]);
  const wp = useMemo(() => weightProgress(weights, profile?.targetWeightKg, today), [weights, profile?.targetWeightKg, today]);
  const fatIn = useMemo(() => ({ sex: profile?.sex, heightCm: profile?.heightCm, weights, measurements }), [profile?.sex, profile?.heightCm, weights, measurements]);
  const fat = useMemo(() => fatEstimate(fatIn), [fatIn]);
  const lost = useMemo(() => fatLost(fatIn), [fatIn]);
  const exOptions = useMemo(() => exerciseOptions(workouts), [workouts]);
  const exSel = exId && exOptions.some((o) => o.id === exId) ? exId : exOptions[0]?.id ?? '';
  const exSeries = useMemo(() => (exSel ? strengthSeries(workouts, exSel) : []), [workouts, exSel]);
  const exSum = useMemo(() => (exSel ? strengthSummary(workouts, exSel, today) : null), [workouts, exSel, today]);
  const diffs = useMemo(() => measureDiffs(measurements), [measurements]);
  const marks = useMemo(() => milestones({ weights, workouts, weeklyTarget, targetKg: profile?.targetWeightKg }), [weights, workouts, weeklyTarget, profile?.targetWeightKg]);
  const runInfo = useMemo(() => runBlock(runs, profile?.runStartDate, toDateKey()), [runs, profile?.runStartDate]);
  const wk = useMemo(() => weekSummary(today, { profile, weights, workouts, activities, dailyLogs, runs }), [profile, weights, workouts, activities, dailyLogs, runs, today]);
  const firstPhoto = useMemo(() => photos.reduce((m, p) => (p.date < m ? p.date : m), '9999-12-31'), [photos]);
  const dayOne = profile?.startDate ?? firstPhoto;
  const prog = programState(profile?.startDate, today);
  const firstDate = useMemo(() => [...weights.map((w) => w.date), ...workouts.map((w) => w.date)].reduce((m, d) => (d < m ? d : m), today), [weights, workouts, today]);
  const table = useMemo(() => [...rows].reverse(), [rows]);
  const extras = useMemo(
    () => ({
      streak: streakWeeks(workouts, weeklyTarget),
      prs30: workouts.filter((w) => w.date >= addDays(toDateKey(), -29)).reduce((a, w) => a + countPRs(w), 0),
    }),
    [workouts, weeklyTarget]
  );

  const reading = useMemo(
    () =>
      rows.length
        ? weeklyReading({ row: rows[rows.length - 1], prev: rows[rows.length - 2] ?? null, logs: dailyLogs, proteinTarget: target?.proteinG ?? null, deficitReal: wk.deficitReal, runs })
        : [],
    [rows, dailyLogs, runs, target, wk.deficitReal]
  );

  const shareGemini = async () => {
    try {
      await Share.share({ message: geminiText({ goal: profile?.goal, targetWeightKg: profile?.targetWeightKg, heightCm: profile?.heightCm }, rows, 12) });
    } catch {
      toast.error('Não foi possível abrir o compartilhamento');
    }
  };

  const savePaste = async () => {
    const text = pasteText.trim();
    if (!user || text.length < 20) return toast.error('Cole a resposta do Gemini');
    try {
      await saveAnalysis(user.uid, {
        kind: 'external',
        model: 'gemini',
        goal: profile?.goal ?? 'maintenance',
        input: { periodStart: rows[0]?.start ?? today, periodEnd: today, workoutsCount: workouts.length, weightEntries: weights.length, measurementEntries: measurements.length, photoIds: [] },
        summary: text,
        strengths: [],
        weaknesses: [],
        recommendations: [],
        trainingAdjustments: [],
        nutrition: { strategy: 'maintenance', rationale: '' },
        disclaimer: 'Resposta de um app externo, colada pelo usuário. Não é recomendação médica.',
      });
      setPasteText('');
      setPasteOpen(false);
      toast.success('Salvo em Análises anteriores');
    } catch {
      toast.error('Não foi possível salvar');
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await shareCsv('evolucao-semanal', evolutionCsv(rows));
    } catch (e) {
      toast.error((e as Error).message || 'Não foi possível exportar');
    } finally {
      setExporting(false);
    }
  };

  if (loading)
    return (
      <ScreenContainer title="Evolução">
        <ActivityIndicator color={colors.primary} />
      </ScreenContainer>
    );

  const weightPts = rows.filter((r) => r.weightKg !== null).map((r) => ({ x: fromDateKey(r.start).getTime(), y: r.weightKg as number }));
  const label = (r: WeekRow) => r.start.slice(8);

  const cards: { title: string; value: string; delta: number | null; unit: string; metric: Metric; digits: number }[] = cmp
    ? [
        { title: 'Peso', value: num(cmp.last.weightKg, 1), delta: diff(cmp.last.weightKg, cmp.prev.weightKg, 1), unit: 'kg', metric: 'weight', digits: 1 },
        { title: 'Cintura', value: num(cmp.last.waistCm, 1), delta: diff(cmp.last.waistCm, cmp.prev.waistCm, 1), unit: 'cm', metric: 'waist', digits: 1 },
        { title: 'Treinos', value: `${cmp.last.trainDays}/${cmp.last.target}`, delta: cmp.last.trainDays - cmp.prev.trainDays, unit: '', metric: 'workouts', digits: 0 },
        { title: 'Kcal média', value: big(cmp.last.kcalAvg), delta: diff(cmp.last.kcalAvg, cmp.prev.kcalAvg, 0), unit: 'kcal', metric: 'kcal', digits: 0 },
        { title: 'Passos', value: big(cmp.last.stepsAvg), delta: diff(cmp.last.stepsAvg, cmp.prev.stepsAvg, 0), unit: '', metric: 'steps', digits: 0 },
        { title: 'Sono', value: num(cmp.last.sleepAvg, 1), delta: diff(cmp.last.sleepAvg, cmp.prev.sleepAvg, 1), unit: 'h', metric: 'sleep', digits: 1 },
      ]
    : [];

  const detail: [string, string][] = sel
    ? [
        ['Peso médio', sel.weightKg === null ? '—' : `${num(sel.weightKg, 1)} kg`],
        ['Variação vs semana anterior', sel.weightDelta === null ? '—' : `${sg(sel.weightDelta)} kg`],
        ['Cintura', sel.waistCm === null ? '—' : `${num(sel.waistCm, 1)} cm`],
        ['Abdômen', sel.abdomenCm === null ? '—' : `${num(sel.abdomenCm, 1)} cm`],
        ['Quadril', sel.hipsCm === null ? '—' : `${num(sel.hipsCm, 1)} cm`],
        ['Treinos feitos', `${sel.trainDays} de ${sel.target}`],
        ['Volume total', sel.volumeKg === null ? '—' : `${big(sel.volumeKg)} kg`],
        ['Kcal média', sel.kcalAvg === null ? '—' : `${big(sel.kcalAvg)} kcal (${sel.kcalDays} dia(s) lançado(s))`],
        ['Saldo kcal da semana', sel.kcalSaldo === null ? '—' : `${sg(sel.kcalSaldo, 0)} kcal`],
        ['Proteína média', sel.proteinAvg === null ? '—' : `${big(sel.proteinAvg)} g`],
        ['Passos médios', sel.stepsAvg === null ? '—' : `${big(sel.stepsAvg)} (${sel.stepsDays} dia(s))`],
        ['Sono médio', sel.sleepAvg === null ? '—' : `${num(sel.sleepAvg, 1)} h (${sel.sleepDays} dia(s))`],
      ]
    : [];

  return (
    <ScreenContainer title="Evolução" subtitle={prog && prog.state !== 'future' ? `Semana ${prog.week} do programa · segunda a domingo` : 'Semana a semana (segunda a domingo)'} avatar>
      <Tutorial id="evolution" />
      <ScrollView showsVerticalScrollIndicator={false}>
        <CheckinBanner />
        <ProgramBanner />

        <EvoBlock
          icon="flag-outline"
          title="Seu progresso"
          open
          summary={
            !wp
              ? 'Registre o peso para ver o progresso'
              : `${wp.remainingKg !== null && wp.pctDone !== null && wp.pctDone < 1 ? `Faltam ${Math.abs(wp.remainingKg).toFixed(1).replace('.', ',')} kg` : `${sg(wp.changeKg)} kg desde o início`}${wp.etaWeeks ? ` · chega em cerca de ${wp.etaWeeks} semanas` : ''}`
          }
        >
          {wp ? <ProgressBody p={wp} /> : <Text variant="body" tone="muted">Sem peso registrado ainda.</Text>}
        </EvoBlock>

        <EvoBlock icon="scale-outline" title="Peso" summary={weights.length ? `${weights.length} registros · atual ${num(weights[weights.length - 1].weightKg, 1)} kg` : 'Sem registros'}>
          <WeightBody weights={weights} target={profile?.targetWeightKg} />
        </EvoBlock>

        <EvoBlock
          icon="body-outline"
          title="Gordura estimada"
          summary={fat.ok ? `Cerca de ${Math.round(fat.est.pct)}% (${Math.round(fat.est.low)}% a ${Math.round(fat.est.high)}%) · estimativa` : `Falta: ${fat.missing.join(', ')}`}
        >
          <BodyFatBody res={fat} lost={lost} onMeasures={() => nav.navigate('Checkin')} onScale={() => nav.navigate('Weight')} />
        </EvoBlock>

        <EvoBlock
          icon="barbell-outline"
          title="Força"
          summary={exSum ? `${exOptions.find((o) => o.id === exSel)?.name}: ${exSum.changePct === null ? `máx. ${num(exSum.best1RM, 1)} kg` : `${sg(exSum.changePct)}% desde o início`}` : 'Faça treinos para ver a força'}
        >
          {exSum ? <StrengthBody options={exOptions} selected={exSel} onSelect={setExId} series={exSeries} summary={exSum} /> : <Text variant="body" tone="muted">Nenhum exercício concluído ainda.</Text>}
        </EvoBlock>

        <EvoBlock icon="camera-outline" title="Fotos" summary={photos.length ? `${photos.length} fotos · Dia 1 a Dia ${Math.max(1, dayNumber(photos.reduce((m, p) => (p.date > m ? p.date : m), firstPhoto), dayOne))}` : 'Sem fotos ainda'}>
          {photos.length ? <PhotosBody photos={photos} firstDate={dayOne} /> : <Text variant="body" tone="muted">Tire fotos na aba Corpo para comparar.</Text>}
        </EvoBlock>

        <EvoBlock icon="calendar-outline" title="Frequência" summary={`${rows.length ? rows[rows.length - 1].trainDays : 0} de ${weeklyTarget} treinos nesta semana · ${extras.streak} semanas seguidas`}>
          <FrequencyBody workouts={workouts} activities={activities} weekCount={rows.length ? rows[rows.length - 1].trainDays : 0} weekTarget={weeklyTarget} streak={extras.streak} />
        </EvoBlock>

        <EvoBlock icon="footsteps-outline" title="Corrida" summary={runInfo.total || runInfo.programWeek !== null ? `${runInfo.programWeek !== null ? `Semana ${runInfo.programWeek} de ${runInfo.programWeeks} · ` : ''}${sg(runInfo.thisWeekKm, 1).replace('+', '')} km nesta semana` : 'Sem corridas ainda'}>
          <RunEvoBody b={runInfo} />
        </EvoBlock>

        <EvoBlock icon="resize-outline" title="Medidas" summary={diffs.length ? `${diffs.length} medidas · cintura ${diffs.find((d) => d.site === 'waist') ? `${sg(diffs.find((d) => d.site === 'waist')!.diff)} cm` : 'sem registro'}` : 'Sem medidas ainda'}>
          <MeasuresBody diffs={diffs} />
        </EvoBlock>

        <EvoBlock icon="trophy-outline" title="Marcos" summary={`${marks.filter((m) => m.done).length} de ${marks.length} conquistas`}>
          <MilestonesBody list={marks} />
        </EvoBlock>

        <EvoBlock icon="git-compare-outline" title="Comparar períodos" summary="Escolha duas datas e veja o que mudou">
          <CompareBody weights={weights} measurements={measurements} workouts={workouts} firstDate={firstDate} />
        </EvoBlock>

        <EvoBlock icon="grid-outline" title="Planilha semanal" summary={`${rows.length} semanas, segunda a domingo`}>
        {!!reading.length && (
          <View style={styles.reading}>
            <Text variant="label" tone="primary">
              LEITURA DA SEMANA
            </Text>
            {reading.map((t) => (
              <Text key={t} variant="body" style={styles.readingLine}>
                {t}
              </Text>
            ))}
            <Text variant="caption" tone="muted">
              Frases geradas por regras, sem adivinhar causa nem indicar dieta.
            </Text>
          </View>
        )}
        {rows.length < 2 || !cmp ? (
          <EmptyState
            icon="stats-chart-outline"
            title="Ainda faltam dados"
            hint="A evolução aparece quando há registros em pelo menos 2 semanas: treinos, alimentação, peso ou medidas."
          />
        ) : (
          <>
            <SectionTitle title={cmp.partial ? 'Esta semana (parcial) vs anterior' : 'Última semana vs anterior'} />
            <Text variant="caption" tone="muted" style={styles.range}>
              {dm(cmp.last.start)} a {dm(cmp.last.end)} comparada com {dm(cmp.prev.start)} a {dm(cmp.prev.end)}
            </Text>
            <View style={styles.grid}>
              {cards.map((c) => {
                const tone = deltaTone(c.metric, c.delta, goal);
                const arrow = c.delta === null || c.delta === 0 ? 'remove' : c.delta > 0 ? 'arrow-up' : 'arrow-down';
                return (
                  <Card key={c.title} style={styles.dcard}>
                    <Text variant="caption" tone="muted">
                      {c.title}
                    </Text>
                    <Text variant="title" tone={c.value === '—' ? 'muted' : 'text'}>
                      {c.value}
                      {c.value !== '—' && !!c.unit && (
                        <Text variant="caption" tone="muted">
                          {' '}
                          {c.unit}
                        </Text>
                      )}
                    </Text>
                    <View style={styles.delta}>
                      <Ionicons name={arrow} size={16} color={toneColor(tone)} />
                      <Text variant="caption" style={{ color: toneColor(tone) }}>
                        {c.delta === null ? 'Sem comparação' : c.delta === 0 ? 'Igual' : `${sg(c.delta, c.digits)}${c.unit ? ` ${c.unit}` : ''}`}
                      </Text>
                    </View>
                  </Card>
                );
              })}
            </View>
            <View style={styles.extras}>
              <Card style={styles.dcard}>
                <Text variant="caption" tone="muted">
                  Sequência de semanas
                </Text>
                <Text variant="title" tone={extras.streak >= 1 ? 'success' : 'text'}>
                  {extras.streak}
                </Text>
              </Card>
              <Card style={styles.dcard}>
                <Text variant="caption" tone="muted">
                  Recordes em 30 dias
                </Text>
                <Text variant="title">{extras.prs30}</Text>
              </Card>
            </View>

            <Text variant="caption" tone="muted" style={styles.range}>
              Toque numa semana para ver o detalhe. Deslize para o lado para ver todas as colunas. Saldo kcal: + passou da meta, − ficou abaixo.
            </Text>
            <WeekTable rows={table} goal={goal} onPressRow={setSel} />

            <SectionTitle title="Gráficos" />
            <Chips options={CHARTS} value={chart} onChange={setChart} />
            <Card>
              {chart === 'peso' &&
                (weightPts.length >= 2 ? (
                  <LineChart raw={weightPts} trend={weightPts} target={profile?.targetWeightKg} />
                ) : (
                  <Text variant="body" tone="muted">
                    Precisa de peso em pelo menos 2 semanas.
                  </Text>
                ))}
              {chart === 'kcal' && <BarChart data={rows.map((r) => ({ label: label(r), value: r.kcalAvg ?? 0 }))} format={(v) => String(Math.round(v))} />}
              {chart === 'treinos' && <BarChart data={rows.map((r) => ({ label: label(r), value: r.trainDays }))} format={(v) => String(Math.round(v))} />}
              {chart === 'volume' && <BarChart data={rows.map((r) => ({ label: label(r), value: r.volumeKg ?? 0 }))} />}
              <Text variant="caption" tone="muted" style={styles.chartNote}>
                {chart === 'peso'
                  ? `Média semanal em kg${profile?.targetWeightKg ? '. A linha verde é a sua meta' : ''}.`
                  : chart === 'kcal'
                    ? 'Média dos dias lançados. Semana sem lançamento fica sem barra.'
                    : chart === 'treinos'
                      ? `Dias de treino por semana. Meta: ${weeklyTarget}.`
                      : 'Volume total da semana (kg × reps).'}{' '}
                Os números são o dia da segunda-feira.
              </Text>
            </Card>

            <Button title="Exportar CSV" icon="download-outline" variant="secondary" onPress={exportCsv} loading={exporting} style={styles.export} />
          </>
        )}
        </EvoBlock>

        <SectionTitle title="Análise" />
        {AI_ENABLED && (
          <>
            <ListRow icon="sparkles-outline" title="Análise com IA" detail="Pontos fortes, pontos fracos e próximos passos" onPress={() => nav.navigate('Analysis')} />
            <ListRow icon="document-text-outline" title="Resumo semanal" detail="Resumo rápido da semana, sem fotos" onPress={() => nav.navigate('Analysis', { run: 'weekly' })} />
          </>
        )}
        <ListRow icon="share-outline" title="Analisar no meu Gemini" detail="Envia um resumo das últimas semanas e um pedido pronto, sem fotos" onPress={shareGemini} />
        <ListRow icon="clipboard-outline" title="Colar a resposta do Gemini" detail="Guarda no histórico de análises" onPress={() => setPasteOpen((o) => !o)} />
        {pasteOpen && (
          <View>
            <Input label="Resposta do Gemini" value={pasteText} onChangeText={setPasteText} multiline style={styles.paste} />
            <Button title="Salvar no histórico" onPress={savePaste} />
          </View>
        )}
        <ListRow icon="time-outline" title="Análises anteriores" detail="Veja as análises que você já gerou" onPress={() => nav.navigate('AnalysisHistory')} />
        <View style={styles.end} />
      </ScrollView>

      <Modal visible={!!sel} animationType="slide" onRequestClose={() => setSel(null)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHead}>
            <View style={styles.flex}>
              <Text variant="title">Semana de {sel ? dm(sel.start) : ''}</Text>
              <Text variant="caption" tone="muted">
                {sel ? `${dm(sel.start)} a ${dm(sel.end)}${sel.isCurrent ? ' · semana atual' : ''}` : ''}
              </Text>
            </View>
            <Pressable onPress={() => setSel(null)} hitSlop={10}>
              <Ionicons name="close" size={26} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            {detail.map(([k, v]) => (
              <View key={k} style={styles.drow}>
                <Text variant="body" tone="muted" style={styles.flex}>
                  {k}
                </Text>
                <Text variant="body" tone={v === '—' ? 'muted' : 'text'} style={styles.dval}>
                  {v}
                </Text>
              </View>
            ))}
            <Text variant="caption" tone="muted" style={styles.chartNote}>
              Traço (—) significa que não houve registro nessa semana.
            </Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  range: { marginTop: -spacing.xs, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dcard: { width: '48.5%', marginBottom: 0 },
  extras: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  chartNote: { marginTop: spacing.sm },
  reading: { marginBottom: spacing.md, gap: spacing.xs },
  readingLine: { marginTop: spacing.xs },
  paste: { minHeight: 120, textAlignVertical: 'top' },
  export: { marginTop: spacing.sm },
  end: { height: spacing.xl },
  modal: { flex: 1, backgroundColor: colors.bg },
  modalHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  modalBody: { padding: spacing.md },
  drow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
  dval: { fontWeight: '600', textAlign: 'right' },
});
