import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import Banner from './Banner';
import Button from './Button';
import Card from './Card';
import Chip from './Chip';
import Input from './Input';
import Text from './Text';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile } from '../services/profile';
import { saveShoe } from '../services/shoes';
import { RunData } from '../hooks/useRunData';
import { RUN_INTRO_KEY } from '../utils/tutorial';
import { saveRunReminder } from '../utils/runPrefs';
import { INTRO_DEFAULT, INTRO_STEPS, IntroState, parseIntro, sortRunDays } from '../utils/running';
import { toDateKey } from '../utils/date';
import { parseNum } from '../utils/workout';
import { toast } from '../utils/toast';
import { colors, radius, spacing, touch } from '../theme';

const SIGNS = [
  'Dor no peito, em repouso, no dia a dia ou ao se exercitar',
  'Tontura forte ou desmaio nos últimos 12 meses',
  'Falta de ar fora do normal ao esforço',
  'Um médico já disse que você só pode fazer atividade supervisionada',
];
const LEVELS = ['Não consigo correr 1 km seguido', 'Corro com várias paradas', 'Corro 10 minutos seguidos'];
const DAYS = [
  { d: 1, l: 'Seg' },
  { d: 2, l: 'Ter' },
  { d: 3, l: 'Qua' },
  { d: 4, l: 'Qui' },
  { d: 5, l: 'Sex' },
  { d: 6, l: 'Sáb' },
  { d: 0, l: 'Dom' },
];
const APPS: [string, string][] = [
  ['Strava', 'grátis; premium pago'],
  ['Garmin Connect', 'se o seu relógio for Garmin'],
  ['NHS Couch to 5K', 'grátis; confira se está na sua loja'],
];

type Props = { data: RunData; onDone: () => void };

export default function RunIntro({ data, onDone }: Props) {
  const { user } = useAuth();
  const [st, setSt] = useState<IntroState | null>(null);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(RUN_INTRO_KEY)
      .then((raw) => {
        const p = parseIntro(raw);
        setSt(p && p !== 'done' ? p : { ...INTRO_DEFAULT, days: data.profile?.runDays?.length === 3 ? data.profile.runDays : INTRO_DEFAULT.days });
      })
      .catch(() => setSt({ ...INTRO_DEFAULT }));
  }, []);

  if (!st) return null;

  const patch = (p: Partial<IntroState>) => {
    const next = { ...st, ...p };
    setSt(next);
    AsyncStorage.setItem(RUN_INTRO_KEY, JSON.stringify(next)).catch(() => {});
  };
  const go = (d: number) => patch({ step: Math.min(INTRO_STEPS - 1, Math.max(0, st.step + d)) });
  const toggleSign = (i: number) => patch({ signals: st.signals.includes(i) ? st.signals.filter((x) => x !== i) : [...st.signals, i] });
  const toggleDay = (d: number) => {
    if (st.days.includes(d)) patch({ days: st.days.filter((x) => x !== d) });
    else if (st.days.length < 3) patch({ days: [...st.days, d] });
  };

  const finish = async () => {
    if (!user || busy) return;
    setBusy(true);
    try {
      const days = sortRunDays(st.days);
      const patchProfile: Record<string, unknown> = { runDays: days };
      if (!data.profile?.runStartDate) patchProfile.runStartDate = toDateKey();
      await updateProfile(user.uid, patchProfile);
      if (st.shoeName.trim()) {
        const retire = parseNum(st.shoeRetire);
        if (retire > 0) await saveShoe(user.uid, { name: st.shoeName, startKm: Math.max(0, parseNum(st.shoeStart)), retireKm: retire });
      }
      const ok = await saveRunReminder(st.hour, days);
      if (!ok) toast.error('Permita as notificações nas configurações para receber o lembrete');
      await AsyncStorage.setItem(RUN_INTRO_KEY, 'done').catch(() => {});
      await data.reload();
      onDone();
    } catch {
      Alert.alert('Não foi possível concluir', 'Tente de novo em instantes.');
    } finally {
      setBusy(false);
    }
  };

  const any = st.signals.length > 0;

  if (paused) {
    return (
      <Card variant="highlight">
        <Text variant="title">Converse com um médico</Text>
        <Text variant="body" tone="muted" style={styles.gap}>
          Com algum desses sinais, o melhor é um médico liberar antes de você começar a correr. Quando estiver liberado, abra a Corrida de novo e continue daqui.
        </Text>
        <Button title="Já conversei com um médico: continuar" variant="secondary" onPress={() => { setPaused(false); go(1); }} />
      </Card>
    );
  }

  return (
    <View>
      <View style={styles.bar}>
        {Array.from({ length: INTRO_STEPS }, (_, i) => (
          <View key={i} style={[styles.seg, i <= st.step && styles.segOn]} />
        ))}
      </View>

      {st.step === 0 && (
        <View>
          <Text variant="label" tone="primary">
            1 DE 5 · SAÚDE
          </Text>
          <Text variant="title" style={styles.gap}>
            Algum destes sinais?
          </Text>
          <Text variant="caption" tone="muted" style={styles.gap}>
            Marque se acontece com você. Isto não é diagnóstico.
          </Text>
          {SIGNS.map((t, i) => (
            <Pressable key={i} onPress={() => toggleSign(i)} style={[styles.opt, st.signals.includes(i) && styles.optOn]} accessibilityRole="checkbox" accessibilityState={{ checked: st.signals.includes(i) }}>
              <Ionicons name={st.signals.includes(i) ? 'checkbox' : 'square-outline'} size={24} color={st.signals.includes(i) ? colors.primary : colors.muted} />
              <Text variant="body" style={styles.flex}>
                {t}
              </Text>
            </Pressable>
          ))}
          {any && <Banner kind="warning" text="Converse com um médico antes de começar a correr. Você pode voltar aqui quando estiver liberado." />}
          <Button title={any ? 'Vou falar com um médico' : 'Nenhum destes'} size="xl" onPress={() => (any ? setPaused(true) : go(1))} style={styles.gap} />
        </View>
      )}

      {st.step === 1 && (
        <View>
          <Text variant="label" tone="primary">
            2 DE 5 · META
          </Text>
          <Text variant="title" style={styles.gap}>
            Sua meta é correr 30 minutos seguidos
          </Text>
          <Card>
            <Text variant="body">São 12 semanas, 3 corridas por semana, alternando trote e caminhada. Depois dos 30 minutos, a próxima meta é 5 km.</Text>
          </Card>
          <Card>
            <Text variant="subtitle">Todo mundo começa na semana 1.</Text>
            <Text variant="caption" tone="muted">
              Você só avança quando cumpre as 3 corridas, com esforço até 5 de 10 e a canela sem dor forte. Repetir a semana faz parte.
            </Text>
          </Card>
          <Text variant="label" tone="muted" style={styles.gap}>
            Como você está hoje?
          </Text>
          {LEVELS.map((t, i) => (
            <Pressable key={i} onPress={() => patch({ level: i })} style={[styles.opt, st.level === i && styles.optOn]}>
              <Text variant="body">{t}</Text>
            </Pressable>
          ))}
          <Button title="Continuar" size="xl" onPress={() => go(1)} style={styles.gap} />
        </View>
      )}

      {st.step === 2 && (
        <View>
          <Text variant="label" tone="primary">
            3 DE 5 · DIAS
          </Text>
          <Text variant="title" style={styles.gap}>
            Em quais dias você corre?
          </Text>
          <Text variant="caption" tone="muted">
            Escolha 3 dias. O padrão é quarta, sábado e domingo.
          </Text>
          <View style={styles.days}>
            {DAYS.map(({ d, l }) => (
              <Chip key={d} label={l} selected={st.days.includes(d)} onPress={() => toggleDay(d)} />
            ))}
          </View>
          <Text variant="label" tone="muted" style={styles.gap}>
            Lembrete nos dias de corrida
          </Text>
          <Card>
            <View style={styles.hourRow}>
              <Text variant="title">{String(st.hour).padStart(2, '0')}:00</Text>
              <View style={styles.hourBtns}>
                <Button title="−" variant="secondary" onPress={() => patch({ hour: (st.hour + 23) % 24 })} style={styles.step} />
                <Button title="+" variant="secondary" onPress={() => patch({ hour: (st.hour + 1) % 24 })} style={styles.step} />
              </View>
            </View>
          </Card>
          <Text variant="caption" tone="muted">
            Você pode mudar o horário ou desligar depois, em Lembretes.
          </Text>
          <Button title="Continuar" size="xl" disabled={st.days.length !== 3} onPress={() => go(1)} style={styles.gap} />
        </View>
      )}

      {st.step === 3 && (
        <View>
          <Text variant="label" tone="primary">
            4 DE 5 · EQUIPAMENTO
          </Text>
          <Text variant="title" style={styles.gap}>
            Seu tênis e suas roupas
          </Text>
          <Card>
            <Text variant="subtitle">Tênis de corrida</Text>
            <Text variant="caption" tone="muted" style={styles.gap}>
              Cadastre para contar os km e avisar a hora de trocar.
            </Text>
            <Input label="Nome do tênis" value={st.shoeName} onChangeText={(v) => patch({ shoeName: v })} autoCapitalize="sentences" placeholder="Ex: Tênis de corrida" />
            <Input label="Km já rodados" value={st.shoeStart} onChangeText={(v) => patch({ shoeStart: v })} keyboardType="decimal-pad" />
            <Input label="Trocar com (km)" value={st.shoeRetire} onChangeText={(v) => patch({ shoeRetire: v })} keyboardType="decimal-pad" />
            <Text variant="caption" tone="muted">
              O valor de 600 km é só uma sugestão; ajuste ao seu tênis.
            </Text>
          </Card>
          <Card>
            <Text variant="caption" tone="muted">
              Escolha um tênis confortável. Pronação não aumentou lesão em novatos. Meia e shorts de compressão são opcionais: não têm benefício comprovado, mas também não fazem mal.
            </Text>
          </Card>
          <Button title="Continuar" size="xl" onPress={() => go(1)} />
          <Button title="Cadastrar depois" variant="ghost" onPress={() => { patch({ shoeName: '' }); go(1); }} style={styles.top} />
        </View>
      )}

      {st.step === 4 && (
        <View>
          <Text variant="label" tone="primary">
            5 DE 5 · APLICATIVOS
          </Text>
          <Text variant="title" style={styles.gap}>
            Como usar com o GymApp
          </Text>
          <Card>
            <Text variant="body">
              Você corre com o relógio e o Strava. O GymApp guia os tempos e guarda o resumo: distância, duração, esforço, FC e dor na canela.
            </Text>
          </Card>
          {APPS.map(([n, d]) => (
            <Card key={n}>
              <View style={styles.hourRow}>
                <Text variant="subtitle">{n}</Text>
                <Text variant="caption" tone="muted" style={styles.right}>
                  {d}
                </Text>
              </View>
            </Card>
          ))}
          <Text variant="caption" tone="muted">
            Pesquisa de 09/12/2026, em sites de terceiros; preços em dólar. Confira na sua loja.
          </Text>
          <Button title="Começar o programa" size="xl" loading={busy} onPress={finish} style={styles.gap} />
        </View>
      )}

      {st.step > 0 && (
        <Button title="Voltar" variant="ghost" onPress={() => go(-1)} style={styles.top} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginVertical: spacing.sm },
  top: { marginTop: spacing.sm },
  bar: { flexDirection: 'row', gap: 4, marginBottom: spacing.md },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  segOn: { backgroundColor: colors.primary },
  opt: { minHeight: touch.min, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.sm },
  optOn: { borderColor: colors.primary },
  days: { flexDirection: 'row', flexWrap: 'wrap', marginVertical: spacing.sm },
  hourRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  hourBtns: { flexDirection: 'row', gap: spacing.sm },
  step: { minWidth: 64 },
  right: { flexShrink: 1, textAlign: 'right' },
});
