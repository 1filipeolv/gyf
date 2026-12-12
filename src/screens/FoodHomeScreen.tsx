import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import Banner from '../components/Banner';
import Button from '../components/Button';
import Card from '../components/Card';
import CheckinBanner from '../components/CheckinBanner';
import FoodBadge from '../components/FoodBadge';
import FoodReminderCard from '../components/FoodReminderCard';
import Input from '../components/Input';
import ListRow from '../components/ListRow';
import NumberField from '../components/NumberField';
import ProgressBar from '../components/ProgressBar';
import ProgressRing from '../components/ProgressRing';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import Tutorial from '../components/Tutorial';
import { useAuth } from '../contexts/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { useTargets } from '../hooks/useTargets';
import { saveDailyLog } from '../services/dailyLogs';
import { RootStackParamList } from '../navigation/types';
import { foodBadge, foodDay, monthStartKey, nextLoggedAt, periodBalance, weekStartKey } from '../utils/foodStatus';
import { macroKcal, macroKcalGap, parseMacros } from '../utils/nutrition';
import { parseNum } from '../utils/workout';
import { addDays, formatDateBR, toDateKey } from '../utils/date';
import { dayEnergy, runNote } from '../utils/balance';
import { toast } from '../utils/toast';
import { haptic } from '../utils/haptics';
import { colors, radius, spacing } from '../theme';

const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');
const sg = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${n0(Math.abs(v))}`;
const str = (n?: number) => (n ? String(n).replace('.', ',') : '');

const dayLabel = (date: string, today: string) =>
  date === today ? 'Hoje' : date === addDays(today, -1) ? 'Ontem' : `${WD[new Date(date + 'T12:00:00').getDay()]} ${date.slice(8)}/${date.slice(5, 7)}`;

export default function FoodHomeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const dash = useDashboard();
  const target = useTargets(dash);
  const runLine = useMemo(() => {
    const e = dayEnergy(toDateKey(), dash);
    return e ? runNote(e) : null;
  }, [dash]);
  const today = toDateKey();
  const tk = target?.kcal ?? null;
  const logs = dash.dailyLogs;

  const [date, setDate] = useState(today);
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carb, setCarb] = useState('');
  const [fat, setFat] = useState('');
  const [notes, setNotes] = useState('');
  const [more, setMore] = useState(false);
  const [water, setWater] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const [saving, setSaving] = useState(false);

  const dayLog = logs.find((l) => l.date === date);
  const todayLog = logs.find((l) => l.date === today);

  useEffect(() => {
    if (dash.loading) return;
    setKcal(str(dayLog?.kcal));
    setProtein(str(dayLog?.proteinG));
    setCarb(str(dayLog?.carbG));
    setFat(str(dayLog?.fatG));
    setNotes(dayLog?.foodNotes ?? '');
    if (dayLog?.carbG || dayLog?.fatG || dayLog?.foodNotes) setMore(true);
  }, [date, dash.loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const todayFd = foodDay(todayLog, today, tk);
  const week = useMemo(() => periodBalance(logs, weekStartKey(today), today, tk), [logs, today, tk]);
  const month = useMemo(() => periodBalance(logs, monthStartKey(today), today, tk), [logs, today, tk]);
  const days7 = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = addDays(today, i - 6);
        return foodDay(logs.find((l) => l.date === d), d, tk);
      }).reverse(),
    [logs, today, tk]
  );

  const k = parseNum(kcal);
  const p = parseNum(protein);
  const c = parseNum(carb);
  const f = parseNum(fat);
  const gap = macroKcalGap(k, p, c, f);

  const select = useCallback((d: string) => {
    haptic.select();
    setDate(d);
  }, []);

  const extract = () => {
    const m = parseMacros(paste);
    let n = 0;
    if (m.kcal !== null) (setKcal(str(m.kcal)), n++);
    if (m.proteinG !== null) (setProtein(str(m.proteinG)), n++);
    if (m.carbG !== null) (setCarb(str(m.carbG)), setMore(true), n++);
    if (m.fatG !== null) (setFat(str(m.fatG)), setMore(true), n++);
    if (n === 0) return toast.info('Não encontrei números no texto');
    toast.success(`${n} de 4 valores preenchidos. Confira antes de salvar`);
    setPaste('');
    setPasteOpen(false);
  };

  const save = async () => {
    if (!user) return;
    if (!k || k > 10000) return Alert.alert('Calorias inválidas', 'Informe de 1 a 10000 kcal.');
    if (protein && p > 1000) return Alert.alert('Proteína inválida', 'Informe até 1000 g.');
    if (carb && c > 1000) return Alert.alert('Carboidrato inválido', 'Informe até 1000 g.');
    if (fat && f > 1000) return Alert.alert('Gordura inválida', 'Informe até 1000 g.');
    setSaving(true);
    try {
      const kcalInt = Math.round(k);
      await saveDailyLog(user.uid, date, {
        kcal: kcalInt,
        proteinG: p ? Math.round(p * 10) / 10 : undefined,
        carbG: c ? Math.round(c * 10) / 10 : undefined,
        fatG: f ? Math.round(f * 10) / 10 : undefined,
        foodNotes: notes.trim() || undefined,
        foodLoggedAt: nextLoggedAt(dayLog, kcalInt, Date.now()),
      });
      toast.success(date < today ? 'Salvo (marcado como atrasado)' : 'Calorias salvas');
      await dash.reload();
    } catch {
      toast.error('Não foi possível salvar');
    } finally {
      setSaving(false);
    }
  };

  if (dash.loading)
    return (
      <ScreenContainer title="Alimentação" subtitle={formatDateBR(today)}>
        <ActivityIndicator color={colors.primary} />
      </ScreenContainer>
    );

  const ringProgress = tk && todayFd.kcal !== null ? todayFd.kcal / tk : 0;
  const todayBadge = foodBadge(todayFd);
  const todayLine =
    todayFd.kcal === null
      ? 'Ainda não lançou hoje'
      : todayFd.delta === null
        ? 'Lançado hoje'
        : `${sg(todayFd.delta)} kcal ${todayFd.delta > 0 ? 'acima da meta' : 'em relação à meta'}`;

  const weekKind = week.logged === 0 ? 'info' : week.saldo > 0 ? 'warning' : 'success';
  const waterL = todayLog?.waterMl ? (todayLog.waterMl / 1000).toFixed(2).replace('.', ',') : null;
  const dayOfMonth = Number(today.slice(8));

  return (
    <ScreenContainer title="Alimentação" subtitle={formatDateBR(today)} avatar>
      <Tutorial id="food" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <CheckinBanner />
        <Card variant="highlight">
          <View style={styles.top}>
            <ProgressRing size={124} strokeWidth={12} progress={ringProgress} color={todayBadge === 'over' ? colors.warning : colors.primary}>
              <Text variant="title">{todayFd.kcal === null ? '—' : n0(todayFd.kcal)}</Text>
              <Text variant="caption" tone="muted">
                kcal hoje
              </Text>
            </ProgressRing>
            <View style={styles.flex}>
              <Text variant="label" tone="primary">
                HOJE
              </Text>
              <Text variant="subtitle">{tk ? `Meta ${n0(tk)} kcal` : 'Meta ainda indisponível'}</Text>
              <Text variant="caption" tone="muted">
                {todayLine}
              </Text>
              {!!runLine && (
                <Text variant="caption" tone="muted">
                  {runLine}
                </Text>
              )}
              <View style={styles.badge}>
                <FoodBadge kind={todayBadge} late={todayFd.late} />
              </View>
            </View>
          </View>
          {!!target && (
            <View style={styles.protein}>
              <ProgressBar
                label="Proteína"
                valueText={`${n0(todayLog?.proteinG ?? 0)} de ${n0(target.proteinG)} g`}
                progress={target.proteinG ? (todayLog?.proteinG ?? 0) / target.proteinG : 0}
              />
            </View>
          )}
        </Card>

        {tk === null ? (
          <Banner kind="info" text="A meta aparece quando sexo, nascimento, altura e peso estiverem preenchidos. Veja o Balanço de calorias." />
        ) : (
          <Banner
            kind={weekKind}
            text={
              week.logged === 0
                ? 'Saldo da semana: ainda sem dias lançados.'
                : `Saldo da semana: ${sg(week.saldo)} kcal (${week.logged} de 7 dias lançados). Saldo é quanto passou (+) ou faltou (−) da meta.`
            }
          />
        )}

        <Card>
          <View style={styles.entryHead}>
            <Text variant="subtitle">{date === today ? 'Lançar hoje' : `Lançar ${dayLabel(date, today).toLowerCase()}`}</Text>
            {date !== today && (
              <Pressable onPress={() => select(today)} hitSlop={8}>
                <Text variant="label" tone="primary">
                  Voltar para hoje
                </Text>
              </Pressable>
            )}
          </View>
          {date !== today && (
            <Text variant="caption" tone="warning" style={styles.late}>
              Este dia já passou: será marcado como atrasado, mas conta no saldo.
            </Text>
          )}
          <NumberField label="Calorias do dia (kcal) · obrigatório" value={kcal} onChangeText={setKcal} step={50} max={10000} unit="kcal" placeholder="Ex: 2300" />
          <NumberField
            label={`Proteína (g) · recomendado${target ? ` · meta ${target.proteinG} g` : ''}`}
            value={protein}
            onChangeText={setProtein}
            step={5}
            max={1000}
            unit="g"
          />

          <Pressable onPress={() => setMore((v) => !v)} style={styles.toggle}>
            <Text variant="label">Mais detalhes (opcional)</Text>
            <Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
          </Pressable>
          {more && (
            <View>
              <View style={styles.row2}>
                <View style={styles.flex}>
                  <Input label="Carbo (g)" value={carb} onChangeText={setCarb} keyboardType="decimal-pad" />
                </View>
                <View style={styles.flex}>
                  <Input label="Gordura (g)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" />
                </View>
              </View>
              {gap !== null && gap > 0.15 && (
                <Text variant="caption" tone="warning" style={styles.gapText}>
                  Pelos macros (4P + 4C + 9G) o total seria ≈ {macroKcal(p, c, f)} kcal, mas você informou {Math.round(k)}. Confira.
                </Text>
              )}
              <Input label="O que comeu" value={notes} onChangeText={setNotes} multiline autoCapitalize="sentences" style={styles.notes} />
            </View>
          )}

          <Text variant="caption" tone="muted" style={styles.hint}>
            Tudo é estimativa. Campos vazios não alteram o que já está salvo.
          </Text>
          <Button title="Salvar" onPress={save} loading={saving} />
          <Button title="Colar da IA" icon="clipboard-outline" variant="secondary" onPress={() => setPasteOpen(true)} style={styles.gapTop} />
        </Card>

        <SectionTitle title="Últimos 7 dias" />
        {days7.map((d) => {
          const kind = foodBadge(d);
          return (
            <Pressable
              key={d.date}
              onPress={() => select(d.date)}
              style={({ pressed }) => [styles.dayRow, d.date === date && styles.daySel, pressed && styles.pressed]}
            >
              <View style={styles.dayLeft}>
                <Text variant="body" style={styles.bold}>
                  {dayLabel(d.date, today)}
                </Text>
                <Text variant="caption" tone="muted">
                  {d.kcal === null ? 'Sem lançamento' : `${n0(d.kcal)} kcal${d.delta !== null ? ` · ${sg(d.delta)}` : ''}`}
                </Text>
              </View>
              <FoodBadge kind={kind} late={d.late} />
            </Pressable>
          );
        })}

        <SectionTitle title="Este mês" />
        <Card>
          <View style={styles.kpis}>
            <Kpi label={`Lançados (de ${dayOfMonth})`} value={String(month.logged)} />
            <Kpi label="Dias acima" value={String(month.overDays)} warn={month.overDays > 0} />
            <Kpi label="Saldo" value={tk && month.logged ? sg(month.saldo) : '—'} warn={month.saldo > 0} />
          </View>
        </Card>
        <ListRow icon="bar-chart-outline" title="Gráficos de 14 dias" detail="Calorias e proteína dia a dia" onPress={() => nav.navigate('Nutrition')} />

        <Card style={styles.waterCard}>
          <Pressable onPress={() => setWater((v) => !v)} style={styles.waterHead}>
            <View style={styles.flex}>
              <Text variant="label">Água (opcional)</Text>
              <Text variant="caption" tone="muted">
                {waterL ? `Hoje: ${waterL} L` : 'Não é necessário para a meta'}
              </Text>
            </View>
            <Ionicons name={water ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
          </Pressable>
          {water && <Button title="Registrar água" icon="water-outline" variant="secondary" onPress={() => nav.navigate('Water')} style={styles.gapTop} />}
        </Card>

        <SectionTitle title="Mais sobre alimentação" />
        <ListRow icon="flame-outline" title="Balanço de calorias" detail="Gasto estimado e metas do dia" onPress={() => nav.navigate('Balance')} />
        <ListRow icon="analytics-outline" title="Gasto real" detail="Quanto seu corpo gasta de verdade" onPress={() => nav.navigate('RealExpenditure')} />

        <FoodReminderCard />
        <View style={styles.end} />
      </ScrollView>

      <Modal visible={pasteOpen} animationType="slide" onRequestClose={() => setPasteOpen(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHead}>
            <Text variant="title">Colar da IA</Text>
            <Pressable onPress={() => setPasteOpen(false)} hitSlop={10}>
              <Ionicons name="close" size={26} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text variant="body" tone="muted">
              Cole o resumo com as calorias e os macros. O app procura os números e preenche os campos para você conferir.
            </Text>
            <Input label="Texto da IA" value={paste} onChangeText={setPaste} multiline placeholder="Ex: 2.300 kcal, 160 g de proteína..." style={styles.paste} />
            <Button title="Extrair números" onPress={extract} disabled={!paste.trim()} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </ScreenContainer>
  );
}

function Kpi({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={styles.kpi}>
      <Text variant="title" tone={warn ? 'warning' : 'text'}>
        {value}
      </Text>
      <Text variant="caption" tone="muted" style={styles.center}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: { flexDirection: 'row', marginTop: spacing.sm },
  protein: { marginTop: spacing.md },
  entryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  late: { marginBottom: spacing.md },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  row2: { flexDirection: 'row', gap: spacing.sm },
  gapText: { marginBottom: spacing.md },
  notes: { height: 80, paddingTop: spacing.sm, textAlignVertical: 'top' },
  hint: { marginBottom: spacing.md },
  gapTop: { marginTop: spacing.sm },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  daySel: { borderColor: colors.primary },
  pressed: { opacity: 0.8 },
  dayLeft: { flex: 1 },
  bold: { fontWeight: '600' },
  kpis: { flexDirection: 'row', gap: spacing.sm },
  kpi: { flex: 1, alignItems: 'center' },
  center: { textAlign: 'center' },
  waterCard: { marginTop: spacing.sm },
  waterHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  end: { height: spacing.xl },
  modal: { flex: 1, backgroundColor: colors.bg },
  modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  modalBody: { padding: spacing.md, gap: spacing.md },
  paste: { height: 180, paddingTop: spacing.sm, textAlignVertical: 'top' },
});
