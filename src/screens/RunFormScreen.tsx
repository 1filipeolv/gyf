import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Banner from '../components/Banner';
import Button from '../components/Button';
import Card from '../components/Card';
import Chip from '../components/Chip';
import Input from '../components/Input';
import Scale from '../components/Scale';
import ScreenContainer from '../components/ScreenContainer';
import Text from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { getOne, getProfile } from '../services/db';
import { RunInput, runDoc } from '../utils/running';
import { saveRun } from '../services/runs';
import { listShoes, saveShoe } from '../services/shoes';
import { getLatestWeightKg } from '../services/weights';
import { RootStackParamList } from '../navigation/types';
import { Run, RunKcalUse, Shoe, UserProfile } from '../types';
import { addDays, formatDateBR, toDateKey } from '../utils/date';
import { mmss, painNotice, parseDuration, rpeLegend, runSummary } from '../utils/runUi';
import { ImportError, STRAVA_APP_URL, STRAVA_WEB_URL, formFill, parseActivityFile } from '../utils/activityFile';
import { parseNum } from '../utils/workout';
import { toast } from '../utils/toast';
import { colors, radius, spacing, touch } from '../theme';

const intOrUndef = (t: string): number | undefined => {
  const n = Math.round(parseNum(t));
  return n > 0 ? n : undefined;
};

export default function RunFormScreen() {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'RunForm'>>().params ?? {};
  const [existing, setExisting] = useState<Run | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [shoes, setShoes] = useState<Shoe[]>([]);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [date, setDate] = useState(toDateKey());
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState(params.durationSec ? mmss(params.durationSec) : '');
  const [rpe, setRpe] = useState<number | null>(4);
  const [pain, setPain] = useState(0);
  const [avgHr, setAvgHr] = useState('');
  const [maxHr, setMaxHr] = useState('');
  const [kcalWatch, setKcalWatch] = useState('');
  const [notes, setNotes] = useState('');
  const [shoeId, setShoeId] = useState<string | undefined>();
  const [more, setMore] = useState(false);
  const [newShoe, setNewShoe] = useState(false);
  const [shoeName, setShoeName] = useState('');
  const [shoeStart, setShoeStart] = useState('0');
  const [shoeRetire, setShoeRetire] = useState('600');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Run | null>(null);
  const [importMsg, setImportMsg] = useState<{ kind: 'info' | 'warning'; title?: string; text: string } | null>(null);
  const [importedDate, setImportedDate] = useState<string | undefined>();
  const originalDate = existing?.date ?? importedDate;

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, s, w, r] = await Promise.all([
        getProfile(user.uid).catch(() => null),
        listShoes(user.uid).catch(() => [] as Shoe[]),
        getLatestWeightKg(user.uid).catch(() => null),
        params.runId ? getOne<Run>(user.uid, 'runs', params.runId).catch(() => null) : Promise.resolve(null),
      ]);
      setProfile(p);
      setShoes(s);
      setWeightKg(w);
      if (r) {
        setExisting(r);
        setDate(r.date);
        setDistance(String(r.distanceKm).replace('.', ','));
        setDuration(mmss(r.durationSec));
        setRpe(r.rpe);
        setPain(r.shinPain ?? 0);
        setAvgHr(r.avgHr ? String(r.avgHr) : '');
        setMaxHr(r.maxHr ? String(r.maxHr) : '');
        setKcalWatch(r.kcalWatch ? String(r.kcalWatch) : '');
        setNotes(r.notes ?? '');
        setShoeId(r.shoeId);
        setMore(!!(r.avgHr || r.maxHr || r.kcalWatch || r.notes || r.shoeId));
      } else if (s.length === 1) setShoeId(s[0].id);
    })();
  }, [user, params.runId]);

  const importFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      const text = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.UTF8 });
      const p = parseActivityFile(text, asset.name);
      const fill = formFill(p);
      setDate(fill.date);
      setImportedDate(fill.date);
      setDistance(fill.distance);
      setDuration(fill.duration);
      setAvgHr(fill.avgHr);
      setMaxHr(fill.maxHr);
      if (fill.avgHr || fill.maxHr) setMore(true);
      const notes = [p.notRun ? `Esta atividade parece ser de ${p.sport}, não de corrida.` : '', p.durationNote ?? ''].filter(Boolean).join(' ');
      setImportMsg({
        kind: p.notRun ? 'warning' : 'info',
        title: `Arquivo lido (${p.format.toUpperCase()})`,
        text: `Confira os números antes de salvar. O esforço (1 a 10) e a dor na canela você escolhe.${notes ? ' ' + notes : ''}`,
      });
    } catch (e) {
      const why = e instanceof ImportError ? e.message : 'Não consegui ler este arquivo. Use um .gpx ou .tcx exportado do Strava ou do relógio.';
      setImportMsg({ kind: 'warning', title: 'Não deu para importar', text: `${why} Nada foi alterado.` });
    }
  };

  const openStrava = async () => {
    try {
      await Linking.openURL(STRAVA_APP_URL);
    } catch {
      try {
        await Linking.openURL(STRAVA_WEB_URL);
      } catch {
        toast.error('Não foi possível abrir o Strava.');
      }
    }
  };

  const addShoe = async () => {
    if (!user) return;
    const name = shoeName.trim();
    if (!name) return Alert.alert('Falta o nome', 'Dê um nome ao tênis.');
    const retire = parseNum(shoeRetire);
    if (!retire) return Alert.alert('Falta a vida útil', 'Informe com quantos km você pretende trocar o tênis.');
    try {
      const id = await saveShoe(user.uid, { name, startKm: parseNum(shoeStart), retireKm: retire });
      setShoes(await listShoes(user.uid));
      setShoeId(id);
      setNewShoe(false);
      setShoeName('');
    } catch {
      toast.error('Não foi possível salvar o tênis.');
    }
  };

  const buildInput = (kcalUse?: RunKcalUse): RunInput | null => {
    const dist = parseNum(distance);
    const dur = parseDuration(duration);
    if (!dist || dist > 100) {
      Alert.alert('Distância inválida', 'Informe a distância em km, por exemplo 2,5.');
      return null;
    }
    if (!dur || dur > 86400) {
      Alert.alert('Duração inválida', 'Informe a duração no formato mm:ss, por exemplo 27:30.');
      return null;
    }
    if (rpe === null) {
      Alert.alert('Falta a intensidade', 'Escolha de 1 a 10 como foi o esforço.');
      return null;
    }
    const a = intOrUndef(avgHr);
    const m = intOrUndef(maxHr);
    if ((a && (a < 30 || a > 250)) || (m && (m < 30 || m > 250)) || (a && m && a > m)) {
      Alert.alert('FC inválida', 'Confira a FC média e a máxima (a média não pode passar da máxima).');
      return null;
    }
    return {
      ...(existing ? { id: existing.id } : {}),
      date,
      durationSec: dur,
      distanceKm: dist,
      rpe,
      avgHr: a,
      maxHr: m,
      kcalWatch: intOrUndef(kcalWatch),
      kcalUse: kcalUse ?? existing?.kcalUse,
      shinPain: pain,
      notes,
      shoeId,
      programWeek: params.week ?? existing?.programWeek,
      programSession: params.session ?? existing?.programSession,
    };
  };

  const save = async () => {
    if (!user || saving) return;
    const input = buildInput();
    if (!input) return;
    setSaving(true);
    try {
      const id = await saveRun(user.uid, input);
      const now = Date.now();
      setSaved({ id, createdAt: existing?.createdAt ?? now, updatedAt: now, ...runDoc(input) } as Run);
      toast.success('Corrida salva');
    } catch {
      toast.error('Não foi possível salvar a corrida.');
    } finally {
      setSaving(false);
    }
  };

  const chooseKcal = async (use: RunKcalUse) => {
    if (!user || !saved) return;
    try {
      await saveRun(user.uid, { ...(saved as unknown as RunInput), id: saved.id, kcalUse: use });
      setSaved({ ...saved, kcalUse: use });
    } catch {
      toast.error('Não foi possível trocar a kcal.');
    }
  };

  const done = () => nav.navigate('Tabs', { screen: 'Workout' });

  if (saved) {
    const sm = runSummary(saved, weightKg, profile?.birthDate, profile?.runHrMax);
    const row = (k: string, v: string) => (
      <View style={styles.kv} key={k}>
        <Text variant="body" tone="muted">
          {k}
        </Text>
        <Text variant="body" style={styles.bold}>
          {v}
        </Text>
      </View>
    );
    return (
      <ScreenContainer title="" stack>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text variant="title" style={styles.gap}>
            Corrida salva
          </Text>
          <Card variant="highlight">
            {sm.pace && row('Ritmo', sm.pace)}
            {sm.zone && row('Zona de FC', `Zona ${sm.zone.zone} · ${sm.zone.pctText}`)}
            {sm.est ? row('Kcal estimada', `${sm.est.kcal} (faixa ${sm.est.low} a ${sm.est.high})`) : row('Kcal estimada', 'registre o peso para estimar')}
            {sm.watch !== null && row('Kcal do relógio', String(sm.watch))}
          </Card>
          {sm.watch !== null && (
            <>
              <Text variant="label" tone="muted" style={styles.label}>
                Qual usar no gasto do dia?
              </Text>
              <View style={styles.chipsRow}>
                <Chip label="Estimada" selected={sm.usedSource !== 'watch'} onPress={() => chooseKcal('estimated')} />
                <Chip label="Do relógio" selected={sm.usedSource === 'watch'} onPress={() => chooseKcal('watch')} />
              </View>
            </>
          )}
          <Banner kind="success" text="Somada às calorias de hoje." />
          {painNotice(saved.shinPain ?? 0) && <Banner kind="warning" text={painNotice(saved.shinPain ?? 0)!.text} />}
          <Button title="Concluir" size="xl" onPress={done} />
          <View style={styles.end} />
        </ScrollView>
      </ScreenContainer>
    );
  }

  const notice = painNotice(pain);
  const today = toDateKey();
  const yesterday = addDays(today, -1);

  return (
    <ScreenContainer title="" stack>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text variant="title">{existing ? 'Editar corrida' : 'Registrar corrida'}</Text>
        {params.week && (
          <Text variant="caption" tone="muted">
            Semana {params.week}, sessão {params.session}
          </Text>
        )}

        {!existing && (
          <View style={styles.importBox}>
            <Button title="Importar arquivo (.gpx ou .tcx)" variant="secondary" onPress={importFile} />
            <Button title="Abrir o Strava" variant="ghost" onPress={openStrava} />
            <Text variant="caption" tone="muted">
              Para exportar: no site do Strava, abra a atividade e procure Exportar GPX. Arquivos .fit ainda não são aceitos.
            </Text>
            {importMsg && <Banner kind={importMsg.kind} title={importMsg.title} text={importMsg.text} style={styles.top} />}
          </View>
        )}

        <Text variant="label" tone="muted" style={styles.label}>
          Dia
        </Text>
        <View style={styles.chipsRow}>
          <Chip label="Hoje" selected={date === today} onPress={() => setDate(today)} />
          <Chip label="Ontem" selected={date === yesterday} onPress={() => setDate(yesterday)} />
          {!!originalDate && originalDate !== today && originalDate !== yesterday && <Chip label={formatDateBR(originalDate)} selected={date === originalDate} onPress={() => setDate(originalDate)} />}
        </View>

        <Text variant="label" tone="muted" style={styles.label}>
          Distância (km)
        </Text>
        <TextInput value={distance} onChangeText={setDistance} keyboardType="decimal-pad" placeholder="0,0" placeholderTextColor={colors.muted} style={styles.big} selectTextOnFocus />

        <Text variant="label" tone="muted" style={styles.label}>
          Duração (mm:ss)
        </Text>
        <TextInput value={duration} onChangeText={setDuration} keyboardType="numbers-and-punctuation" placeholder="27:30" placeholderTextColor={colors.muted} style={styles.mid} selectTextOnFocus />

        <Text variant="label" tone="muted" style={styles.label}>
          Intensidade (1 a 10)
        </Text>
        <Scale min={1} max={10} perRow={5} value={rpe} onChange={setRpe} />
        <Text variant="caption" tone="muted" style={styles.hint}>
          {rpe === null ? 'Escolha como foi o esforço.' : `${rpe}: ${rpeLegend(rpe)}`}. 4–5 dá para conversar, 6–7 é puxado, 9–10 é no limite.
        </Text>

        <Text variant="label" tone="muted" style={styles.label}>
          Dor na canela (0 a 10)
        </Text>
        <Scale min={0} max={10} perRow={6} value={pain} onChange={setPain} />
        {notice && <Banner kind={notice.kind === 'warning' ? 'warning' : 'info'} text={notice.text} style={styles.top} />}

        <Pressable onPress={() => setMore((m) => !m)} style={styles.link} hitSlop={8}>
          <Text variant="label" tone="muted">
            Mais detalhes (FC, kcal do relógio, tênis, observações)
          </Text>
          <Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
        </Pressable>
        {more && (
          <View>
            <View style={styles.two}>
              <View style={styles.flex}>
                <Input label="FC média" value={avgHr} onChangeText={setAvgHr} keyboardType="number-pad" placeholder="opcional" />
              </View>
              <View style={styles.flex}>
                <Input label="FC máxima" value={maxHr} onChangeText={setMaxHr} keyboardType="number-pad" placeholder="opcional" />
              </View>
            </View>
            <Input label="Kcal do relógio" value={kcalWatch} onChangeText={setKcalWatch} keyboardType="number-pad" placeholder="opcional" />
            <Text variant="label" tone="muted" style={styles.label}>
              Tênis
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.shoes}>
              <Chip label="Sem tênis" selected={!shoeId} onPress={() => setShoeId(undefined)} />
              {shoes.map((s) => (
                <Chip key={s.id} label={s.name} selected={shoeId === s.id} onPress={() => setShoeId(s.id)} />
              ))}
              <Chip label="+ Novo tênis" onPress={() => setNewShoe((v) => !v)} />
            </ScrollView>
            {newShoe && (
              <Card>
                <Input label="Nome do tênis" value={shoeName} onChangeText={setShoeName} autoCapitalize="sentences" placeholder="Ex: Tênis de corrida" />
                <Input label="Km já rodados" value={shoeStart} onChangeText={setShoeStart} keyboardType="decimal-pad" />
                <Input label="Trocar com (km)" value={shoeRetire} onChangeText={setShoeRetire} keyboardType="decimal-pad" />
                <Text variant="caption" tone="muted" style={styles.hint}>
                  O valor de 600 km é só uma sugestão comum; ajuste ao seu tênis.
                </Text>
                <Button title="Salvar tênis" variant="secondary" onPress={addShoe} />
              </Card>
            )}
            <Input label="Observações" value={notes} onChangeText={setNotes} autoCapitalize="sentences" placeholder="Como foi, calor, ladeira..." multiline style={styles.notes} />
          </View>
        )}

        <Button title={existing ? 'Salvar alterações' : 'Salvar corrida'} size="xl" loading={saving} onPress={save} style={styles.save} />
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginBottom: spacing.md },
  importBox: { marginTop: spacing.md, gap: spacing.xs },
  label: { marginTop: spacing.md, marginBottom: spacing.xs },
  hint: { marginTop: spacing.sm },
  top: { marginTop: spacing.md, marginBottom: 0 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 0 },
  big: { height: 72, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, color: colors.text, fontSize: 36, fontWeight: '700', paddingHorizontal: spacing.md },
  mid: { height: touch.min, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, color: colors.text, fontSize: 24, fontWeight: '700', paddingHorizontal: spacing.md },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: touch.min, marginTop: spacing.md },
  two: { flexDirection: 'row', gap: spacing.sm },
  shoes: { flexGrow: 0, marginBottom: spacing.md },
  notes: { height: 96, paddingTop: spacing.sm, textAlignVertical: 'top' },
  save: { marginTop: spacing.md },
  kv: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  bold: { fontWeight: '700' },
  end: { height: spacing.xl },
});
