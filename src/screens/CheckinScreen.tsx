import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import Banner from '../components/Banner';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import NumberField from '../components/NumberField';
import ProgressBar from '../components/ProgressBar';
import Text from '../components/Text';
import Tutorial from '../components/Tutorial';
import { useAuth } from '../contexts/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { saveWeight } from '../services/weights';
import { saveMeasurement } from '../services/measurements';
import { MAIN_SITES, SITE_LABELS, SITE_LIST } from '../constants/measurements';
import { MeasurementSite } from '../types';
import { RootStackParamList } from '../navigation/types';
import { findCheckin, isLate, targetSunday } from '../utils/checkin';
import { formatDateBR, toDateKey } from '../utils/date';
import { parseNum } from '../utils/workout';
import { toast } from '../utils/toast';
import { colors, spacing } from '../theme';

const OTHERS = SITE_LIST.filter((s) => !MAIN_SITES.includes(s));
const fmt = (n?: number) => (n ? String(n).replace('.', ',') : '');
const STEPS = ['Peso', 'Medidas', 'Foto'];

export default function CheckinScreen() {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dash = useDashboard();
  const today = toDateKey();
  const sunday = targetSunday(today);

  const existingW = useMemo(() => findCheckin(dash.weights, sunday), [dash.weights, sunday]);
  const existingM = useMemo(() => findCheckin(dash.measurements, sunday), [dash.measurements, sunday]);
  const lastW = dash.weights[dash.weights.length - 1];
  const lastM = dash.measurements[dash.measurements.length - 1];

  const [step, setStep] = useState(0);
  const [kg, setKg] = useState('');
  const [vals, setVals] = useState<Partial<Record<MeasurementSite, string>>>({});
  const [all, setAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (dash.loading || ready) return;
    const w = existingW ?? lastW;
    setKg(fmt(w?.weightKg));
    setVals(Object.fromEntries(Object.entries(existingM?.values ?? {}).map(([k, v]) => [k, fmt(v)])));
    setReady(true);
  }, [dash.loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const recordDate = existingW?.date ?? today;
  const late = isLate(recordDate, sunday);
  const first = dash.weights.length === 0;

  const next = () => {
    if (step === 0) {
      const w = parseNum(kg);
      if (!w || w < 20 || w > 400) return Alert.alert('Peso inválido', 'Informe o peso em kg (20 a 400).');
    }
    setStep((s) => Math.min(2, s + 1));
  };

  const save = async () => {
    if (!user) return;
    const w = parseNum(kg);
    if (!w || w < 20 || w > 400) {
      setStep(0);
      return Alert.alert('Peso inválido', 'Informe o peso em kg (20 a 400).');
    }
    const values: Partial<Record<MeasurementSite, number>> = {};
    for (const s of SITE_LIST) {
      const raw = vals[s];
      if (!raw) continue;
      const v = parseNum(raw);
      if (!v || v < 5 || v > 300) {
        setStep(1);
        return Alert.alert('Medida inválida', `${SITE_LABELS[s]}: informe em cm (5 a 300).`);
      }
      values[s] = v;
    }
    setSaving(true);
    try {
      const now = Date.now();
      const mark = { forSunday: sunday };
      await saveWeight(user.uid, recordDate, w, undefined, now, mark);
      if (Object.keys(values).length) await saveMeasurement(user.uid, existingM?.date ?? recordDate, values, now, mark);
      toast.success(late && !first ? 'Check-in salvo (atrasado)' : 'Check-in salvo');
      nav.goBack();
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar.');
      setSaving(false);
    }
  };

  const field = (s: MeasurementSite) => (
    <View key={s} style={styles.half}>
      <Input
        label={`${SITE_LABELS[s]} (cm)`}
        value={vals[s] ?? ''}
        onChangeText={(t) => setVals((v) => ({ ...v, [s]: t }))}
        keyboardType="decimal-pad"
        placeholder={fmt(lastM?.values[s])}
      />
    </View>
  );

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Tutorial
        id="checkin"
        steps={[
          { title: 'Check-in da semana', text: 'Todo domingo registre seu peso. As medidas são opcionais, mas ajudam muito nos gráficos e na análise.' },
          { title: 'Sem pressão', text: 'Esqueceu? Faça na segunda ou depois: ele só fica marcado como atrasado. O app nunca trava.' },
        ]}
      />
      <Text variant="caption" tone="muted">
        Semana de {formatDateBR(sunday)} · Passo {step + 1} de 3
      </Text>
      <Text variant="title" style={styles.title}>
        {STEPS[step]}
      </Text>
      <ProgressBar progress={(step + 1) / 3} />

      {late && !first && !existingW && (
        <Banner kind="warning" text="Fora do domingo: será salvo como atrasado, mas conta para a semana." />
      )}
      {!!existingW && <Banner kind="success" text="Check-in desta semana já concluído. Você pode corrigir os valores." />}

      {step === 0 && (
        <Card>
          <NumberField label="Peso (kg) · obrigatório" value={kg} onChangeText={setKg} step={0.1} min={20} max={400} unit="kg" placeholder="Ex: 82,4" />
          {!!lastW && !existingW && (
            <Text variant="caption" tone="muted">
              Último peso: {fmt(lastW.weightKg)} kg em {formatDateBR(lastW.date)}. Ajuste se mudou.
            </Text>
          )}
        </Card>
      )}

      {step === 1 && (
        <View>
          <Text variant="body" tone="muted" style={styles.hint}>
            Opcional. Preencha o que quiser; vazio não apaga nada.
          </Text>
          <View style={styles.grid}>{MAIN_SITES.map(field)}</View>
          <Pressable onPress={() => setAll((v) => !v)} style={styles.toggle}>
            <Text variant="label">{all ? 'Mostrar menos' : `Mostrar todas as medidas (${SITE_LIST.length})`}</Text>
            <Ionicons name={all ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
          </Pressable>
          {all && <View style={styles.grid}>{OTHERS.map(field)}</View>}
        </View>
      )}

      {step === 2 && (
        <Card>
          <Text variant="subtitle">Foto (opcional)</Text>
          <Text variant="body" tone="muted" style={styles.hint}>
            Sem obrigação. A primeira foto vira o Dia 1 da sua linha do tempo.
          </Text>
          <Button title="Adicionar foto" icon="camera-outline" variant="secondary" onPress={() => nav.navigate('Photos')} />
        </Card>
      )}

      <View style={styles.actions}>
        {step < 2 ? <Button title="Próximo" onPress={next} /> : <Button title="Concluir check-in" onPress={save} loading={saving} />}
        {step > 0 && <Button title="Voltar" variant="ghost" onPress={() => setStep((s) => s - 1)} style={styles.back} />}
      </View>
      <View style={styles.end} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md },
  title: { marginBottom: spacing.sm },
  hint: { marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  half: { width: '48%' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  actions: { marginTop: spacing.lg },
  back: { marginTop: spacing.sm },
  end: { height: spacing.xl },
});
