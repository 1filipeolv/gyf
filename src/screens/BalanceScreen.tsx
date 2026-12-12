import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Banner from '../components/Banner';
import Button from '../components/Button';
import Card from '../components/Card';
import Chips from '../components/Chips';
import Input from '../components/Input';
import ListRow from '../components/ListRow';
import PairBars from '../components/PairBars';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { RootStackParamList } from '../navigation/types';
import { DEFAULT_LOSS, LOSS_RATES } from '../constants/effort';
import { updateProfile } from '../services/profile';
import { dayEnergy, lastDays, missingProfile, Overrides, planTargets, runNote, weekSummary } from '../utils/balance';
import { dailyDeficit, GOAL_RULES, GoalKey, uncertaintyBand } from '../utils/energy';
import { parseNum } from '../utils/workout';
import { toDateKey } from '../utils/date';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

const KEY = 'energy_targets';
const LOSS_OPTIONS = LOSS_RATES.map((r) => ({ key: String(r), label: String(r).replace('.', ',') }));

const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${n0(Math.abs(v))}`;
const kgw = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2).replace('.', ',')}`;

export default function BalanceScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const dash = useDashboard();
  const today = toDateKey();
  const [over, setOver] = useState<Overrides>({});
  const [kcalT, setKcalT] = useState('');
  const [protT, setProtT] = useState('');
  const [fatT, setFatT] = useState('');
  const [loss, setLoss] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(KEY)
        .then((v) => {
          const o: Overrides = v ? JSON.parse(v) : {};
          setOver(o);
          setKcalT(o.kcal ? String(o.kcal) : '');
          setProtT(o.proteinG ? String(o.proteinG) : '');
          setFatT(o.fatG ? String(o.fatG) : '');
        })
        .catch(() => {});
    }, [])
  );

  const lossKg = loss ?? dash.profile?.weeklyLossKg ?? DEFAULT_LOSS;
  const inp = useMemo(
    () => ({
      profile: dash.profile ? { ...dash.profile, weeklyLossKg: lossKg } : null,
      weights: dash.weights,
      workouts: dash.workouts,
      activities: dash.activities,
      dailyLogs: dash.dailyLogs,
      runs: dash.runs,
    }),
    [dash.profile, dash.weights, dash.workouts, dash.activities, dash.dailyLogs, dash.runs, lossKg]
  );

  const missing = missingProfile(dash.profile, dash.weights.length > 0);
  const todayE = useMemo(() => dayEnergy(today, inp), [today, inp]);
  const days = useMemo(() => lastDays(today, 7, inp), [today, inp]);
  const week = useMemo(() => weekSummary(today, inp), [today, inp]);
  const plan = useMemo(() => planTargets(inp, today, !!over.useReal), [inp, today, over.useReal]);

  const saveOverrides = async (o: Overrides) => {
    setOver(o);
    await AsyncStorage.setItem(KEY, JSON.stringify(o)).catch(() => {});
  };

  const saveOver = async () => {
    const o: Overrides = { useReal: over.useReal };
    const k = Math.round(parseNum(kcalT));
    const p = Math.round(parseNum(protT));
    const f = Math.round(parseNum(fatT));
    if (kcalT && (k < 800 || k > 8000)) return toast.error('Calorias entre 800 e 8000');
    if (protT && (p < 20 || p > 500)) return toast.error('Proteína entre 20 e 500 g');
    if (fatT && (f < 10 || f > 300)) return toast.error('Gordura entre 10 e 300 g');
    if (k) o.kcal = k;
    if (p) o.proteinG = p;
    if (f) o.fatG = f;
    await saveOverrides(o);
    toast.success('Metas salvas');
  };

  const resetOver = async () => {
    setKcalT('');
    setProtT('');
    setFatT('');
    await saveOverrides({ useReal: over.useReal });
    toast.info('Metas automáticas');
  };

  const pickLoss = async (r: number) => {
    if (!user) return;
    setLoss(r);
    try {
      await updateProfile(user.uid, { weeklyLossKg: r });
      dash.reload();
    } catch {
      toast.error('Não foi possível salvar o ritmo');
    }
  };

  if (dash.loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );

  if (missing.length)
    return (
      <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
        <Card>
          <Text variant="subtitle">Complete o perfil para ver o balanço</Text>
          <Text variant="body" tone="muted" style={styles.gap}>
            O cálculo começa pelo gasto do corpo em repouso. Falta: {missing.join(', ')}.
          </Text>
          <Button title="Abrir perfil" onPress={() => nav.navigate('Profile')} />
        </Card>
      </ScrollView>
    );

  const goal = (dash.profile?.goal ?? 'maintenance') as GoalKey;
  const isLoss = goal === 'fat_loss';
  const t = plan?.targets;
  const base = plan?.base;
  const shownKcal = t ? over.kcal ?? t.kcal : null;
  const shownProtein = t ? over.proteinG ?? t.proteinG : 0;
  const shownFat = t ? over.fatG ?? t.fatG : 0;
  const shownCarb = shownKcal ? Math.max(0, Math.round((shownKcal - 4 * shownProtein - 9 * shownFat) / 4)) : 0;
  const belowBmr = !!shownKcal && !!base && shownKcal < base.bmr;
  const chart = days.map((d) => ({ label: d.date.slice(8), a: d.intake ?? 0, b: Math.round(d.total) }));
  const dayDeficit = todayE && todayE.intake !== null ? -(todayE.balance as number) : null;

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text variant="caption" tone="warning">
        Tudo aqui é estimativa. Use como tendência, não como medição exata.
      </Text>

      {shownKcal !== null && t && base && (
        <Card variant="highlight" style={styles.gapTop}>
          <Text variant="label" tone="primary">
            QUANTO COMER HOJE
          </Text>
          <Text variant="number">{n0(shownKcal)} kcal</Text>
          <Text variant="caption" tone="muted">
            {isLoss && t.plan
              ? `Gasto por dia (${n0(base.value)}) menos o déficit do seu ritmo (${n0(t.plan.deficit)}). Faixa de erro: ± ${n0(uncertaintyBand(base.value, null))}.`
              : `Gasto por dia (${n0(base.value)}) com ${GOAL_RULES[goal].label.toLowerCase()}.`}
          </Text>
          <Text variant="caption" tone="muted">
            Base do gasto: {base.source === 'real' ? 'gasto real aprendido' : 'estimativa dos últimos 7 dias'}.
          </Text>
        </Card>
      )}
      {isLoss && t?.plan?.capped && (
        <Banner kind="info" text="O déficit foi limitado a 25% do seu gasto por segurança." />
      )}
      {belowBmr && base && (
        <Banner
          kind="warning"
          text={`Sua meta ficou abaixo do gasto em repouso (${n0(base.bmr)} kcal, o que você gasta parado). Confira se esse ritmo é seguro para você.`}
        />
      )}

      <SectionTitle title="Hoje" />
      {todayE && (
        <Card>
          <View style={styles.kpis}>
            <Kpi label="Gasto" value={n0(todayE.total)} />
            <Kpi label="Comeu" value={todayE.intake === null ? '—' : n0(todayE.intake)} />
            <Kpi
              label="Déficit"
              value={dayDeficit === null ? '—' : signed(dayDeficit)}
              color={dayDeficit === null ? undefined : dayDeficit >= 0 ? colors.success : colors.warning}
            />
          </View>
          <View style={styles.rows}>
            <Row label="Corpo em repouso" value={n0(todayE.bmr)} />
            <Row label="Treino" value={`+${n0(todayE.workout)}`} />
            {todayE.run > 0 && <Row label={todayE.runWatch ? 'Corrida (relógio)' : 'Corrida (estimativa)'} value={`+${n0(todayE.run)}`} />}
            <Row label={`Passos (${n0(todayE.stepsCounted)})`} value={`+${n0(todayE.steps)}`} />
            <Row label="Outras atividades" value={`+${n0(todayE.activity)}`} />
          </View>
          {!!runNote(todayE) && (
            <Text variant="caption" tone="muted">
              {runNote(todayE)}
            </Text>
          )}
          <Text variant="caption" tone="muted">
            Corpo em repouso (TMB) é o que você gasta parado. Treino usa a duração real e o esforço do Perfil. Passos já contados em corrida ou caminhada não entram duas vezes.
          </Text>
          {todayE.intake === null && (
            <Button title="Lançar calorias de hoje" variant="ghost" onPress={() => nav.navigate('Tabs', { screen: 'FoodHome' })} style={styles.gapTop} />
          )}
        </Card>
      )}

      <SectionTitle title="Seu ritmo de perda" />
      <Card>
        {isLoss ? (
          <>
            <Chips options={LOSS_OPTIONS} value={String(lossKg)} onChange={(k) => pickLoss(Number(k))} />
            <Text variant="caption" tone="muted">
              kg por semana. Déficit de cerca de {n0(dailyDeficit(lossKg))} kcal por dia (1 kg ≈ 7.700 kcal, é uma aproximação).
            </Text>
          </>
        ) : (
          <Text variant="caption" tone="muted">
            O ritmo de perda vale para o objetivo Perda de gordura. Mude o objetivo no Perfil para usá-lo.
          </Text>
        )}
      </Card>

      <SectionTitle title="Últimos 7 dias" />
      <Card>
        <Row label="Horas de treino" value={`${week.workoutHours.toFixed(1).replace('.', ',')} h`} />
        <Row label="Média de passos" value={week.stepsAvg === null ? '—' : n0(week.stepsAvg)} />
        <Row label="Gasto médio por dia" value={week.expenditureAvg === null ? '—' : n0(week.expenditureAvg)} />
        <Row label="Comeu em média" value={week.intakeAvg === null ? '—' : n0(week.intakeAvg)} />
        <Row
          label="Déficit real por dia"
          value={week.deficitReal === null ? '—' : signed(week.deficitReal)}
          color={week.deficitReal === null ? undefined : week.deficitReal >= 0 ? colors.success : colors.warning}
        />
        <Row
          label="Peso por semana (previsto x real)"
          value={`${week.predictedKgWeek === null ? '—' : kgw(week.predictedKgWeek)} x ${week.actualKgWeek === null ? '—' : kgw(week.actualKgWeek)} kg`}
        />
        <Text variant="caption" tone="muted" style={styles.gapTop}>
          {week.deficitReal === null
            ? 'Lance as calorias em pelo menos 3 dos últimos 7 dias para ver o déficit real.'
            : `Déficit real = gasto médio menos o que você comeu (${week.intakeDays} de 7 dias com alimentação). Previsto vem das calorias; real vem da balança.`}
        </Text>
        <View style={styles.gapTop}>
          <PairBars data={chart} aLabel="Comeu" bLabel="Gasto estimado" />
        </View>
      </Card>

      <SectionTitle title="Gasto real aprendido" />
      <Card style={base?.real ? undefined : styles.dashed}>
        {base?.real ? (
          <>
            <Row label="Real (peso + comida)" value={`${n0(base.real)} kcal`} />
            <Row label="Estimado" value={`${n0(base.estimate)} kcal`} />
            <Text variant="caption" tone="muted" style={styles.gapTop}>
              O real aprende com 4 semanas de peso e comida registrados e costuma ser mais fiel ao seu corpo.
            </Text>
            <Button
              title={over.useReal ? 'Voltar ao estimado' : 'Usar o real'}
              variant={over.useReal ? 'ghost' : 'secondary'}
              onPress={() => saveOverrides({ ...over, useReal: !over.useReal })}
              style={styles.gapTop}
            />
          </>
        ) : (
          <Text variant="caption" tone="muted">
            Precisa de 4 semanas de peso e comida registrados. Quando liberar, aparece aqui ao lado do estimado.
          </Text>
        )}
        <ListRow icon="trending-up-outline" title="Ver detalhes do gasto real" onPress={() => nav.navigate('RealExpenditure')} />
      </Card>

      <SectionTitle title="Metas" />
      {t && shownKcal !== null ? (
        <Card>
          <View style={styles.kpis}>
            <Kpi label="Kcal" value={n0(shownKcal)} />
            <Kpi label="Proteína g" value={String(shownProtein)} />
            <Kpi label="Gordura g" value={String(shownFat)} />
            <Kpi label="Carbo g" value={String(shownCarb)} />
          </View>
          {todayE?.intake != null && (
            <Text variant="caption" tone="muted" style={styles.gapTop}>
              Hoje: {n0(todayE.intake)} de {n0(shownKcal)} kcal ({Math.round((todayE.intake / shownKcal) * 100)}%).
            </Text>
          )}
          <Text variant="caption" tone="muted" style={styles.gapTop}>
            Proteína: {t.proteinRangeG[0]} a {t.proteinRangeG[1]} g/dia é a faixa para o seu objetivo; a meta automática fica em {t.proteinG} g. Gordura: no mínimo 0,8 g/kg e 20% das kcal. Carboidrato: o que sobra.
          </Text>
          <Text variant="label" style={styles.gapTop}>
            Editar (vazio = automático)
          </Text>
          <Input label="Calorias (kcal)" value={kcalT} onChangeText={setKcalT} keyboardType="number-pad" placeholder={String(t.kcal)} />
          <Input label="Proteína (g)" value={protT} onChangeText={setProtT} keyboardType="number-pad" placeholder={String(t.proteinG)} />
          <Input label="Gordura (g)" value={fatT} onChangeText={setFatT} keyboardType="number-pad" placeholder={String(t.fatG)} />
          <Button title="Salvar metas" onPress={saveOver} />
          <Button title="Voltar ao automático" variant="ghost" onPress={resetOver} style={styles.gapTop} />
        </Card>
      ) : (
        <Text variant="caption" tone="muted">
          Metas indisponíveis sem peso e perfil.
        </Text>
      )}
      <View style={{ height: spacing.xl * 2 }} />
    </ScrollView>
  );
}

function Kpi({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.kpi}>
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
    <View style={styles.row}>
      <Text variant="body" tone="muted" style={styles.flex}>
        {label}
      </Text>
      <Text variant="body" style={color ? { color } : undefined}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md },
  center: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  gap: { marginVertical: spacing.sm },
  gapTop: { marginTop: spacing.sm },
  dashed: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  kpis: { flexDirection: 'row', gap: spacing.sm },
  kpi: { flex: 1, alignItems: 'center' },
  rows: { marginVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  flex: { flex: 1 },
});
