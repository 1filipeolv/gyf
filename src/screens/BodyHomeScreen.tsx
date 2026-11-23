import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ScreenContainer from '../components/ScreenContainer';
import Card from '../components/Card';
import CheckinBanner from '../components/CheckinBanner';
import ListRow from '../components/ListRow';
import SectionTitle from '../components/SectionTitle';
import Tutorial from '../components/Tutorial';
import Text from '../components/Text';
import { useDashboard } from '../hooks/useDashboard';
import { RootStackParamList } from '../navigation/types';
import { weightSummary } from '../utils/dashboard';
import { dayNumber, formatDateBR } from '../utils/date';
import { colors, spacing } from '../theme';

const f1 = (v: number) => v.toFixed(1).replace('.', ',');
const sg = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${f1(Math.abs(v))}`;

export default function BodyHomeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { weights, measurements, photos, loading } = useDashboard();
  const ws = weightSummary(weights);
  const lastW = weights[weights.length - 1];
  const lastM = measurements[measurements.length - 1];
  const waist = [...measurements].reverse().find((m) => !!m.values.waist);
  const photoDates = photos.map((p) => p.date).sort();

  const trend =
    ws && ws.rate !== null && weights.length >= 3
      ? `Tendência: ${sg(ws.rate)} kg por semana`
      : 'Tendência aparece com 3 ou mais pesos';

  if (loading)
    return (
      <ScreenContainer title="Corpo" subtitle="Peso, medidas e fotos">
        <ActivityIndicator color={colors.primary} />
      </ScreenContainer>
    );

  return (
    <ScreenContainer title="Corpo" subtitle="Peso, medidas e fotos" avatar>
      <Tutorial id="body" />
      <ScrollView showsVerticalScrollIndicator={false}>
        <CheckinBanner />

        <Card variant="highlight">
          {lastW ? (
            <>
              <Text variant="label" tone="primary">
                ÚLTIMO PESO
              </Text>
              <Text variant="number">{f1(lastW.weightKg)} kg</Text>
              <Text variant="caption" tone="muted">
                {formatDateBR(lastW.date)} · {trend}
              </Text>
              {!!waist && (
                <Text variant="body" style={styles.waist}>
                  Cintura: {f1(waist.values.waist as number)} cm
                </Text>
              )}
            </>
          ) : (
            <>
              <Text variant="subtitle">Sem peso registrado</Text>
              <Text variant="caption" tone="muted">
                Faça o check-in para começar o seu histórico.
              </Text>
            </>
          )}
        </Card>

        <SectionTitle title="Seu corpo" />
        <ListRow icon="checkmark-done-outline" title="Check-in da semana" detail="Peso e medidas, de preferência no domingo" onPress={() => nav.navigate('Checkin')} />
        <ListRow
          icon="scale-outline"
          title="Peso"
          detail={lastW ? `Último: ${f1(lastW.weightKg)} kg · ${formatDateBR(lastW.date)}` : 'Registre seu peso'}
          onPress={() => nav.navigate('Weight')}
        />
        <ListRow
          icon="resize-outline"
          title="Medidas"
          detail={lastM ? `Última: ${formatDateBR(lastM.date)}` : 'Registre suas medidas'}
          onPress={() => nav.navigate('Measurements')}
        />
        <ListRow
          icon="camera-outline"
          title="Fotos de progresso"
          detail={photos.length ? `${photos.length} foto(s) · linha do tempo até o Dia ${dayNumber(photoDates[photoDates.length - 1], photoDates[0])}` : 'A primeira foto vira o Dia 1'}
          onPress={() => nav.navigate('Photos')}
        />
        <ListRow icon="git-compare-outline" title="Comparar fotos" detail="Veja a mudança entre duas fotos" onPress={() => nav.navigate('PhotoCompare')} />
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  waist: { marginTop: spacing.sm },
  end: { height: spacing.xl },
});
