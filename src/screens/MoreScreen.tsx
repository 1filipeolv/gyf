import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ScreenContainer from '../components/ScreenContainer';
import ListRow from '../components/ListRow';
import CheckinBanner from '../components/CheckinBanner';
import CheckinReminderCard from '../components/CheckinReminderCard';
import SectionTitle from '../components/SectionTitle';
import Tutorial from '../components/Tutorial';
import { RootStackParamList } from '../navigation/types';
import { resetTutorials } from '../utils/tutorial';
import { toast } from '../utils/toast';
import { spacing } from '../theme';

export default function MoreScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <ScreenContainer title="Mais">
      <Tutorial id="more" />
      <ScrollView showsVerticalScrollIndicator={false}>
        <CheckinBanner />
        <SectionTitle title="Registros extras" />
        <ListRow icon="moon-outline" title="Passos e sono" detail="Gráficos de 14 dias e lembrete" onPress={() => nav.navigate('DailyLog')} />
        <ListRow icon="walk-outline" title="Atividades extras" detail="Corrida, caminhada, bicicleta, natação" onPress={() => nav.navigate('Activities')} />

        <SectionTitle title="Conta e dados" />
        <ListRow icon="person-outline" title="Perfil" detail="Dados pessoais, objetivo e descanso" onPress={() => nav.navigate('Profile')} />
        <ListRow icon="cloud-download-outline" title="Dados e backup" detail="Exportar e restaurar" onPress={() => nav.navigate('Backup')} />

        <SectionTitle title="Lembretes" />
        <CheckinReminderCard />

        <SectionTitle title="Ajuda" />
        <ListRow
          icon="help-circle-outline"
          title="Rever tutoriais"
          detail="Os passos de primeiro uso voltam a aparecer"
          chevron={false}
          onPress={async () => {
            await resetTutorials();
            toast.success('Os tutoriais vão aparecer de novo ao abrir cada área');
          }}
        />
        <View style={styles.spacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  spacer: { height: spacing.xl },
});
