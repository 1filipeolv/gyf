import React from 'react';
import { Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Banner from './Banner';
import { useCheckinStatus } from '../hooks/useCheckinStatus';
import { RootStackParamList } from '../navigation/types';
import { formatDateBR } from '../utils/date';

export default function CheckinBanner() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const s = useCheckinStatus();
  if (s.status !== 'pending') return null;

  const text = s.first
    ? 'Faça seu primeiro check-in: peso e, se quiser, medidas. Toque para começar.'
    : s.late
      ? `Você ainda não concluiu o check-in da semana. Atrasado desde domingo (${formatDateBR(s.sunday).slice(0, 5)}). Toque para fazer agora.`
      : 'Hoje é dia de check-in: registre seu peso e, se quiser, medidas. Toque para fazer.';

  return (
    <Pressable onPress={() => nav.navigate('Checkin')} accessibilityRole="button" accessibilityLabel="Abrir check-in da semana">
      <Banner kind={s.late && !s.first ? 'warning' : 'info'} title="Check-in da semana" text={text} />
    </Pressable>
  );
}
