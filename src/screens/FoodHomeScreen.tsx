import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ScreenContainer from '../components/ScreenContainer';
import Card from '../components/Card';
import Button from '../components/Button';
import ListRow from '../components/ListRow';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import { useDashboard } from '../hooks/useDashboard';
import { useTargets } from '../hooks/useTargets';
import { RootStackParamList } from '../navigation/types';
import { foodDay, periodBalance, weekStartKey } from '../utils/foodStatus';
import { formatDateBR, toDateKey } from '../utils/date';
import { spacing } from '../theme';

const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');
const sg = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${n0(Math.abs(v))}`;

export default function FoodHomeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dash = useDashboard();
  const target = useTargets(dash);
  const today = toDateKey();
  const tk = target?.kcal ?? null;
  const fd = foodDay(dash.dailyLogs.find((l) => l.date === today), today, tk);
  const week = periodBalance(dash.dailyLogs, weekStartKey(today), today, tk);

  const sub =
    fd.kcal === null
      ? tk
        ? `Meta ${n0(tk)} kcal. Registre o que você comeu hoje.`
        : 'Registre as calorias de hoje.'
      : tk
        ? `Meta ${n0(tk)} · ${fd.status === 'over' ? 'acima da meta' : 'dentro da meta'} (${sg(fd.delta ?? 0)})`
        : 'Meta indisponível sem perfil completo';

  return (
    <ScreenContainer title="Alimentação" subtitle={formatDateBR(today)}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Card variant="highlight">
          <Text variant="label" tone="primary">
            KCAL DE HOJE
          </Text>
          <Text variant="title" tone={fd.status === 'over' ? 'warning' : 'text'} style={styles.big}>
            {fd.kcal === null ? 'Pendente' : `${n0(fd.kcal)} kcal`}
          </Text>
          <Text variant="caption" tone="muted">
            {sub}
          </Text>
          {tk !== null && week.logged > 0 && (
            <Text variant="caption" tone="muted">
              Saldo da semana: {sg(week.saldo)} kcal em {week.logged} dia(s)
            </Text>
          )}
          <Button
            title={fd.kcal === null ? 'Lançar calorias de hoje' : 'Editar calorias de hoje'}
            onPress={() => nav.navigate('Nutrition')}
            style={styles.cta}
          />
        </Card>

        <SectionTitle title="Mais sobre alimentação" />
        <ListRow icon="flame-outline" title="Balanço de calorias" detail="Gasto estimado e metas do dia" onPress={() => nav.navigate('Balance')} />
        <ListRow icon="analytics-outline" title="Gasto real" detail="Quanto seu corpo gasta de verdade" onPress={() => nav.navigate('RealExpenditure')} />
        <ListRow icon="water-outline" title="Água" detail="Contador de copos e lembretes" onPress={() => nav.navigate('Water')} />
        <View style={styles.spacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  big: { marginTop: spacing.xs },
  cta: { marginTop: spacing.md },
  spacer: { height: spacing.xl },
});
