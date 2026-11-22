import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ScreenContainer from '../components/ScreenContainer';
import Banner from '../components/Banner';
import Card from '../components/Card';
import Button from '../components/Button';
import ListRow from '../components/ListRow';
import SectionTitle from '../components/SectionTitle';
import Text from '../components/Text';
import { useDashboard } from '../hooks/useDashboard';
import { RootStackParamList } from '../navigation/types';
import { checkinState, missingLabel } from '../utils/checkin';
import { formatDateBR, toDateKey } from '../utils/date';
import { spacing } from '../theme';

const fmt = (v: number) => v.toFixed(1).replace('.', ',');

export default function BodyHomeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { weights, measurements, photos } = useDashboard();
  const today = toDateKey();
  const ck = checkinState(weights, measurements, today);
  const lastW = weights[weights.length - 1];
  const lastM = measurements[measurements.length - 1];

  return (
    <ScreenContainer title="Corpo" subtitle="Peso, medidas e fotos">
      <ScrollView showsVerticalScrollIndicator={false}>
        {ck.done ? (
          <Banner kind="success" title="Check-in da semana feito" text="Peso e medidas já foram registrados." />
        ) : (
          <Card variant="warning">
            <Text variant="subtitle">Check-in da semana</Text>
            <Text variant="caption" tone="muted">
              Falta {missingLabel(ck)}
              {ck.late ? ` · atrasado desde ${formatDateBR(ck.due)}` : ''}
            </Text>
            <Button title="Fazer check-in" onPress={() => nav.navigate('Checkin')} style={styles.cta} />
          </Card>
        )}

        <SectionTitle title="Seu corpo" />
        <ListRow
          icon="scale-outline"
          title="Peso"
          detail={lastW ? `Último: ${fmt(lastW.weightKg)} kg · ${formatDateBR(lastW.date)}` : 'Registre seu peso'}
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
          detail={photos.length ? `${photos.length} foto(s) guardada(s)` : 'Registre sua primeira foto'}
          onPress={() => nav.navigate('Photos')}
        />
        <ListRow icon="git-compare-outline" title="Comparar fotos" detail="Veja a mudança entre duas fotos" onPress={() => nav.navigate('PhotoCompare')} />
        <View style={styles.spacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  cta: { marginTop: spacing.md },
  spacer: { height: spacing.xl },
});
