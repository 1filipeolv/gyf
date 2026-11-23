import React, { useCallback, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import Banner from '../components/Banner';
import Button from '../components/Button';
import Card from '../components/Card';
import Chips from '../components/Chips';
import Input from '../components/Input';
import ListRow from '../components/ListRow';
import ProgressBar from '../components/ProgressBar';
import Text from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_EFFORT, DEFAULT_LOSS, EFFORT_HINTS, EFFORT_LABELS, LOSS_RATES } from '../constants/effort';
import { GOAL_LABELS } from '../constants/profile';
import { SITE_LABELS } from '../constants/measurements';
import { RootStackParamList } from '../navigation/types';
import { getProfile } from '../services/db';
import { listMeasurements, saveMeasurement } from '../services/measurements';
import { listPhotos, removePhoto, savePhoto } from '../services/photos';
import { listPlans } from '../services/plans';
import { updateProfile } from '../services/profile';
import { listWeights, saveWeight } from '../services/weights';
import { BodyWeight, EffortLevel, Goal, MeasurementSite, Plan, Sex, UserProfile } from '../types';
import { planTargets } from '../utils/balance';
import { toDateKey } from '../utils/date';
import { cancelCheckinReminder, cancelDailyReminder, cancelFoodReminder, ensureNotificationPermission, scheduleCheckinReminder, scheduleDailyReminder, scheduleFoodReminder } from '../utils/notify';
import {
  clampStep,
  defaultStartDate,
  formatKeyBR,
  maskDateBR,
  ONBOARDING_STEPS,
  parseDateBR,
  parseNumber,
  photoStepOk,
  planOk,
  programState,
  startBannerText,
  validateAbout,
  validateGoal,
  validateMeasures,
  validateSteps,
} from '../utils/onboarding';
import { setGate } from '../utils/onboardingGate';
import { CHECKIN_REMINDER_KEY, FOOD_REMINDER_KEY } from '../utils/reminders';
import { toast } from '../utils/toast';
import { colors, radius, spacing } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Onboarding'>;

const SEX = [
  { key: 'male', label: 'Homem' },
  { key: 'female', label: 'Mulher' },
];
const GOALS = (Object.keys(GOAL_LABELS) as Goal[]).map((k) => ({ key: k, label: GOAL_LABELS[k] }));
const LOSS = LOSS_RATES.map((r) => ({ key: String(r), label: String(r).replace('.', ',') }));
const EFFORT = (Object.keys(EFFORT_LABELS) as EffortLevel[]).map((k) => ({ key: k, label: EFFORT_LABELS[k] }));
const START = [
  { key: 'tomorrow', label: 'Amanhã' },
  { key: 'today', label: 'Hoje' },
  { key: 'other', label: 'Outra data' },
];
const OPTIONAL_SITES: MeasurementSite[] = ['shoulders', 'chest', 'abdomen', 'glutes', 'bicepRight', 'thighRight', 'calfRight'];
const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');

export default function OnboardingScreen() {
  const nav = useNavigation<Nav>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const today = toDateKey();
  const loaded = useRef(false);
  const [step, setStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [sex, setSex] = useState<Sex | undefined>();
  const [birth, setBirth] = useState('');
  const [height, setHeight] = useState('');

  const [goal, setGoal] = useState<Goal | undefined>();
  const [weight, setWeight] = useState('');
  const [target, setTarget] = useState('');
  const [loss, setLoss] = useState(DEFAULT_LOSS);
  const [effort, setEffort] = useState<EffortLevel>(DEFAULT_EFFORT);
  const [startMode, setStartMode] = useState('tomorrow');
  const [startText, setStartText] = useState('');

  const [neck, setNeck] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [others, setOthers] = useState<Record<string, string>>({});
  const [more, setMore] = useState(false);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [hasFront, setHasFront] = useState(false);
  const [camDenied, setCamDenied] = useState(false);
  const [later, setLater] = useState(false);

  const [plans, setPlans] = useState<Plan[]>([]);

  const [stepsGoal, setStepsGoal] = useState('8000');
  const [rDaily, setRDaily] = useState(true);
  const [rCheckin, setRCheckin] = useState(true);
  const [rFood, setRFood] = useState(true);

  const startKey = startMode === 'tomorrow' ? defaultStartDate(today) : startMode === 'today' ? today : parseDateBR(startText) ?? '';

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let alive = true;
      (async () => {
        try {
          const p = await getProfile(user.uid);
          if (!alive) return;
          if (p?.onboardingDone) {
            setGate('done');
            nav.reset({ index: 0, routes: [{ name: 'Tabs' }] });
            return;
          }
          const [pl, photos] = await Promise.all([listPlans(user.uid), listPhotos(user.uid)]);
          if (!alive) return;
          setPlans(pl);
          setHasFront(photos.some((x) => x.angle === 'front'));
          if (loaded.current) return;
          loaded.current = true;
          const [ws, ms] = await Promise.all([listWeights(user.uid), listMeasurements(user.uid)]);
          if (!alive) return;
          if (p) {
            setName(p.name ?? '');
            setSex(p.sex);
            if (p.birthDate) setBirth(formatKeyBR(p.birthDate));
            if (p.heightCm) setHeight(String(p.heightCm));
            if (p.targetWeightKg) {
              setGoal(p.goal);
              setTarget(String(p.targetWeightKg));
            }
            if (p.weeklyLossKg) setLoss(p.weeklyLossKg);
            if (p.effortLevel) setEffort(p.effortLevel);
            if (p.startDate && p.startDate >= today) {
              const k = p.startDate === defaultStartDate(today) ? 'tomorrow' : p.startDate === today ? 'today' : 'other';
              setStartMode(k);
              if (k === 'other') setStartText(formatKeyBR(p.startDate));
            }
            if (p.stepsGoal) setStepsGoal(String(p.stepsGoal));
          }
          if (ws.length) setWeight(String(ws[ws.length - 1].weightKg).replace('.', ','));
          const m = ms[ms.length - 1]?.values;
          if (m) {
            if (m.neck) setNeck(String(m.neck));
            if (m.waist) setWaist(String(m.waist));
            if (m.hips) setHips(String(m.hips));
            const o: Record<string, string> = {};
            OPTIONAL_SITES.forEach((s) => m[s] && (o[s] = String(m[s])));
            setOthers(o);
          }
          setStep(clampStep(p?.onboardingStep));
        } catch {
          if (alive && !loaded.current) {
            loaded.current = true;
            setStep(0);
          }
        }
      })();
      return () => {
        alive = false;
      };
    }, [user, nav, today])
  );

  const go = (n: number) => {
    setErr(null);
    setStep(n);
    if (user) updateProfile(user.uid, { onboardingStep: n }).catch(() => {});
  };

  const profileDraft = useMemo(() => {
    const w = parseNumber(weight);
    const b = parseDateBR(birth);
    if (!sex || !b || !goal || !Number.isFinite(w)) return null;
    return {
      inp: {
        profile: { uid: '', name, email: '', sex, birthDate: b, heightCm: parseNumber(height), goal, experience: 'beginner', weightUnit: 'kg', restTimerDefaultSec: 90, weeklyLossKg: loss, effortLevel: effort, createdAt: 0, updatedAt: 0 } as UserProfile,
        weights: [{ id: today, date: today, weightKg: w, createdAt: 0, updatedAt: 0 }] as BodyWeight[],
        workouts: [],
        activities: [],
        dailyLogs: [],
      },
    };
  }, [name, sex, birth, height, goal, weight, loss, effort, today]);
  const plan = useMemo(() => (profileDraft ? planTargets(profileDraft.inp, today) : null), [profileDraft, today]);

  const pickPhoto = async (src: 'camera' | 'gallery') => {
    if (!user || busy) return;
    setErr(null);
    try {
      if (src === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setCamDenied(true);
          setErr('Sem permissão da câmera. Escolha da galeria ou deixe para depois.');
          return;
        }
      }
      const r = src === 'camera' ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (r.canceled || !r.assets[0]) return;
      setBusy(true);
      const old = (await listPhotos(user.uid)).filter((x) => x.angle === 'front' && x.date === startKey);
      for (const o of old) await removePhoto(user.uid, o);
      await savePhoto(user.uid, r.assets[0].uri, startKey, 'front', parseNumber(weight) || undefined);
      setPhotoUri(r.assets[0].uri);
      setHasFront(true);
      setLater(false);
    } catch {
      setErr('Não foi possível salvar a foto.');
    } finally {
      setBusy(false);
    }
  };

  const applyReminders = async () => {
    const any = rDaily || rCheckin || rFood;
    const ok = any ? await ensureNotificationPermission() : false;
    if (any && !ok) toast.info('Notificações bloqueadas. Os lembretes ficaram desligados.');
    if (rCheckin && ok) {
      await AsyncStorage.setItem(CHECKIN_REMINDER_KEY, '9');
      await scheduleCheckinReminder(9);
    } else {
      await AsyncStorage.setItem(CHECKIN_REMINDER_KEY, 'off');
      await cancelCheckinReminder();
    }
    if (rFood && ok) {
      await AsyncStorage.setItem(FOOD_REMINDER_KEY, '21');
      await scheduleFoodReminder(21);
    } else {
      await AsyncStorage.setItem(FOOD_REMINDER_KEY, 'off');
      await cancelFoodReminder();
    }
    if (rDaily && ok) {
      await AsyncStorage.setItem('daily_reminder_hour', '21');
      await scheduleDailyReminder(21);
    } else {
      await AsyncStorage.removeItem('daily_reminder_hour');
      await cancelDailyReminder();
    }
  };

  const next = async () => {
    if (!user || busy || step === null) return;
    setErr(null);
    const id = ONBOARDING_STEPS[step];
    setBusy(true);
    try {
      if (id === 'welcome') return go(1);
      if (id === 'about') {
        const e = validateAbout({ name, sex, birthDate: birth, heightCm: height });
        if (e) return setErr(e);
        await updateProfile(user.uid, { name: name.trim(), sex, birthDate: parseDateBR(birth) as string, heightCm: parseNumber(height) });
        return go(2);
      }
      if (id === 'goal') {
        const e = validateGoal({ goal, weightKg: weight, targetKg: target, lossKg: loss, effort, startDate: startKey }, today);
        if (e) return setErr(e);
        await updateProfile(user.uid, {
          goal,
          targetWeightKg: parseNumber(target),
          weeklyLossKg: goal === 'fat_loss' ? loss : undefined,
          effortLevel: effort,
          startDate: startKey,
        });
        await saveWeight(user.uid, today, parseNumber(weight));
        return go(3);
      }
      if (id === 'measures') {
        const e = validateMeasures({ sex, neck, waist, hips, others });
        if (e) return setErr(e);
        const values: Partial<Record<MeasurementSite, number>> = { neck: parseNumber(neck), waist: parseNumber(waist) };
        if (sex === 'female') values.hips = parseNumber(hips);
        Object.entries(others).forEach(([k, v]) => v.trim() && (values[k as MeasurementSite] = parseNumber(v)));
        await saveMeasurement(user.uid, today, values);
        return go(4);
      }
      if (id === 'photo') {
        if (!photoStepOk(hasFront, camDenied, later)) return setErr('Tire ou escolha a foto de frente do Dia 1.');
        if (!hasFront) await updateProfile(user.uid, { photoPending: true });
        return go(5);
      }
      if (id === 'plan') {
        const pl = await listPlans(user.uid);
        setPlans(pl);
        if (!planOk(pl)) return setErr('Crie ou cole o seu plano com pelo menos 1 dia de treino.');
        return go(6);
      }
      if (id === 'food') return go(7);
      if (id === 'steps') {
        const e = validateSteps(stepsGoal);
        if (e) return setErr(e);
        await updateProfile(user.uid, { stepsGoal: Math.round(parseNumber(stepsGoal)) });
        await applyReminders();
        return go(8);
      }
      await updateProfile(user.uid, { onboardingDone: true, onboardingStep: undefined });
      setGate('done');
      nav.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch {
      setErr('Não foi possível salvar. Verifique a conexão e tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  if (step === null) return <View style={styles.wrap} />;
  const id = ONBOARDING_STEPS[step];
  const total = ONBOARDING_STEPS.length - 1;
  const days = plans.reduce((a, p) => a + p.routineIds.length, 0);
  const label = id === 'welcome' || id === 'summary' ? 'Começar' : id === 'food' ? 'Confirmar meta' : 'Continuar';
  const startNote = startKey ? startBannerText(startKey, today) : null;
  const prog = programState(startKey || undefined, today);

  return (
    <KeyboardAvoidingView style={[styles.wrap, { paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.top}>
        {step > 0 ? (
          <Pressable onPress={() => go(step - 1)} style={styles.back} hitSlop={8} accessibilityLabel="Voltar">
            <Text variant="title">‹</Text>
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <View style={styles.flex}>
          <ProgressBar progress={step / total} />
          <Text variant="caption" tone="muted" style={styles.stepLabel}>
            {step === 0 ? 'Bem-vindo' : id === 'summary' ? 'Tudo pronto' : `Passo ${step} de ${total - 1}`}
            {step > 0 && ['about', 'goal', 'measures', 'photo', 'plan'].includes(id) ? ' · obrigatório' : ''}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {id === 'welcome' && (
          <View>
            <Text variant="title" style={styles.big}>
              Vamos montar o seu programa
            </Text>
            <Text variant="body" style={styles.p}>
              1. Você treina, anota a comida e os passos.
            </Text>
            <Text variant="body" style={styles.p}>
              2. O app calcula quanto você gasta e quantas calorias comer para o seu objetivo.
            </Text>
            <Text variant="body" style={styles.p}>
              3. Fotos e medidas mostram a sua evolução desde o Dia 1.
            </Text>
            <Text variant="caption" tone="muted" style={styles.p}>
              Leva uns 5 minutos. Se fechar o app, você volta de onde parou.
            </Text>
            <Button title="Já tenho um backup" variant="ghost" onPress={() => nav.navigate('Backup')} />
          </View>
        )}

        {id === 'about' && (
          <View>
            <Text variant="title">Sobre você</Text>
            <Text variant="caption" tone="muted" style={styles.p}>
              Usado nos cálculos de gasto e de gordura.
            </Text>
            <Input label="Nome" value={name} onChangeText={setName} autoCapitalize="words" />
            <Chips options={SEX} value={sex ?? ''} onChange={(k) => setSex(k as Sex)} />
            <Input label="Data de nascimento (DD/MM/AAAA)" value={birth} onChangeText={(t) => setBirth(maskDateBR(t))} keyboardType="number-pad" placeholder="12/05/1996" />
            <Input label="Altura (cm)" value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="180" />
          </View>
        )}

        {id === 'goal' && (
          <View>
            <Text variant="title">Seu objetivo</Text>
            <Chips options={GOALS} value={goal ?? ''} onChange={(k) => setGoal(k as Goal)} />
            <Input label="Peso atual (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="92" />
            <Input label="Peso meta (kg)" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="79" />
            {goal === 'fat_loss' && (
              <>
                <Text variant="label" style={styles.sec}>
                  Ritmo de perda por semana (kg)
                </Text>
                <Chips options={LOSS} value={String(loss)} onChange={(k) => setLoss(Number(k))} />
              </>
            )}
            <Text variant="label" style={styles.sec}>
              Esforço do treino
            </Text>
            <Chips options={EFFORT} value={effort} onChange={(k) => setEffort(k as EffortLevel)} />
            <Text variant="caption" tone="muted">
              {EFFORT_HINTS[effort]}
            </Text>
            <Text variant="label" style={styles.sec}>
              Data de início
            </Text>
            <Chips options={START} value={startMode} onChange={setStartMode} />
            {startMode === 'other' && <Input label="Data (DD/MM/AAAA)" value={startText} onChangeText={(t) => setStartText(maskDateBR(t))} keyboardType="number-pad" />}
            {!!startKey && (
              <Text variant="caption" tone="muted">
                O Dia 1 será {formatKeyBR(startKey)}.
              </Text>
            )}
          </View>
        )}

        {id === 'measures' && (
          <View>
            <Text variant="title">Medidas de partida</Text>
            <Text variant="caption" tone="muted" style={styles.p}>
              Use fita métrica. Pescoço e cintura entram no cálculo de gordura.
            </Text>
            <Input label="Pescoço (cm) · obrigatório" value={neck} onChangeText={setNeck} keyboardType="decimal-pad" />
            <Input label="Cintura (cm) · obrigatório" value={waist} onChangeText={setWaist} keyboardType="decimal-pad" />
            {sex === 'female' && <Input label="Quadril (cm) · obrigatório" value={hips} onChangeText={setHips} keyboardType="decimal-pad" />}
            <ListRow icon="resize-outline" title={more ? 'Menos medidas' : 'Mais medidas (opcional)'} onPress={() => setMore(!more)} />
            {more && OPTIONAL_SITES.map((s) => <Input key={s} label={`${SITE_LABELS[s]} (cm)`} value={others[s] ?? ''} onChangeText={(t) => setOthers({ ...others, [s]: t })} keyboardType="decimal-pad" />)}
          </View>
        )}

        {id === 'photo' && (
          <View>
            <Text variant="title">Sua foto do Dia 1</Text>
            <Text variant="caption" tone="muted" style={styles.p}>
              De frente, corpo inteiro, boa luz. A foto fica só no seu celular.
            </Text>
            {photoUri || hasFront ? (
              <View style={styles.photoBox}>{photoUri ? <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" /> : <Text variant="body">Foto de frente já salva. ✓</Text>}</View>
            ) : (
              <View style={styles.photoBox}>
                <Text variant="body" tone="muted">
                  Foto de frente
                </Text>
              </View>
            )}
            <Button title={hasFront ? 'Tirar outra foto' : 'Tirar foto'} icon="camera-outline" onPress={() => pickPhoto('camera')} loading={busy} />
            <Button title="Escolher da galeria" variant="ghost" onPress={() => pickPhoto('gallery')} disabled={busy} />
            {camDenied && !hasFront && (
              <View style={styles.sec}>
                <Banner kind="warning" text="Sem a câmera, você pode fazer depois. Uma faixa vai lembrar até a foto ser feita." />
                <Chips options={[{ key: 'now', label: 'Vou escolher agora' }, { key: 'later', label: 'Fazer depois' }]} value={later ? 'later' : 'now'} onChange={(k) => setLater(k === 'later')} />
              </View>
            )}
          </View>
        )}

        {id === 'plan' && (
          <View>
            <Text variant="title">Seu plano de treino</Text>
            <Text variant="caption" tone="muted" style={styles.p}>
              Crie os dias de treino ou cole a sua planilha. Mínimo de 1 dia.
            </Text>
            <Card>
              <Text variant="label">{plans.length ? `${plans.length} plano(s) · ${days} dia(s) de treino` : 'Nenhum plano ainda'}</Text>
            </Card>
            <Button title={plans.length ? 'Editar plano' : 'Criar ou colar plano'} icon="create-outline" onPress={() => nav.navigate('PlanEdit', plans[0] ? { plan: plans[0] } : undefined)} />
          </View>
        )}

        {id === 'food' && (
          <View>
            <Text variant="title">Sua meta de calorias</Text>
            {plan ? (
              <>
                <Card variant="highlight" style={styles.center}>
                  <Text variant="number">{n0(plan.targets.kcal)}</Text>
                  <Text variant="caption" tone="muted">
                    kcal por dia
                  </Text>
                </Card>
                <Text variant="body" style={styles.p}>
                  {plan.targets.plan
                    ? `Gasto estimado de ${n0(plan.base.value)} kcal menos o déficit de ${n0(plan.targets.plan.deficit)} kcal do ritmo de ${String(loss).replace('.', ',')} kg por semana.`
                    : `Gasto estimado de ${n0(plan.base.value)} kcal, ajustado ao seu objetivo.`}
                </Text>
                <Text variant="caption" tone="muted">
                  Proteína sugerida: {plan.targets.proteinG} g. É uma estimativa e se ajusta sozinha com o seu peso, treinos e comida.
                </Text>
                {plan.targets.plan?.belowBmr && <Banner kind="warning" text="Essa meta ficou abaixo do gasto em repouso. Considere um ritmo mais leve." />}
              </>
            ) : (
              <Text variant="body" tone="muted" style={styles.p}>
                Volte e complete os dados para calcular a meta. Você também pode ajustar depois no Balanço.
              </Text>
            )}
          </View>
        )}

        {id === 'steps' && (
          <View>
            <Text variant="title">Passos e lembretes</Text>
            <Input label="Meta de passos por dia" value={stepsGoal} onChangeText={setStepsGoal} keyboardType="number-pad" />
            <Text variant="label" style={styles.sec}>
              Lembretes (você muda depois no menu do avatar)
            </Text>
            <Chips options={[{ key: 'on', label: 'Anotar passos e sono, 21h' }, { key: 'off', label: 'Sem esse' }]} value={rDaily ? 'on' : 'off'} onChange={(k) => setRDaily(k === 'on')} />
            <Chips options={[{ key: 'on', label: 'Check-in de domingo, 9h' }, { key: 'off', label: 'Sem esse' }]} value={rCheckin ? 'on' : 'off'} onChange={(k) => setRCheckin(k === 'on')} />
            <Chips options={[{ key: 'on', label: 'Lançar calorias, 21h' }, { key: 'off', label: 'Sem esse' }]} value={rFood ? 'on' : 'off'} onChange={(k) => setRFood(k === 'on')} />
          </View>
        )}

        {id === 'summary' && (
          <View>
            <Text variant="title">Resumo</Text>
            <Card>
              <Sum k="Objetivo" v={goal ? GOAL_LABELS[goal] : '—'} />
              <Sum k="Peso" v={`${weight || '—'} → ${target || '—'} kg`} />
              {goal === 'fat_loss' && <Sum k="Ritmo" v={`${String(loss).replace('.', ',')} kg por semana`} />}
              <Sum k="Meta diária" v={plan ? `${n0(plan.targets.kcal)} kcal` : '—'} />
              <Sum k="Meta de passos" v={n0(parseNumber(stepsGoal) || 0)} />
              <Sum k="Plano" v={`${days} dia(s)`} />
              <Sum k="Início" v={startKey ? formatKeyBR(startKey) : '—'} />
            </Card>
            {prog?.state === 'future' && !!startNote && <Banner kind="info" text={startNote} />}
          </View>
        )}

        {!!err && (
          <Text variant="body" tone="danger" style={styles.p}>
            {err}
          </Text>
        )}
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: spacing.md + insets.bottom }]}>
        <Button title={label} size="xl" onPress={next} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

function Sum({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.sum}>
      <Text variant="body" tone="muted" style={styles.flex}>
        {k}
      </Text>
      <Text variant="body">{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingTop: spacing.sm },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { marginTop: 4 },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  big: { marginTop: spacing.lg },
  p: { marginVertical: spacing.sm },
  sec: { marginTop: spacing.md },
  center: { alignItems: 'center', marginTop: spacing.md },
  photoBox: { height: 220, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginVertical: spacing.sm, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  bottom: { padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  sum: { flexDirection: 'row', alignItems: 'center', minHeight: 40 },
});
