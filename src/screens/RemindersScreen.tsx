import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CheckinReminderCard from '../components/CheckinReminderCard';
import DailyReminderCard from '../components/DailyReminderCard';
import FoodReminderCard from '../components/FoodReminderCard';
import RunReminderCard from '../components/RunReminderCard';
import ListRow from '../components/ListRow';
import SectionTitle from '../components/SectionTitle';
import { RootStackParamList } from '../navigation/types';
import { colors, spacing } from '../theme';

export default function RemindersScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      <SectionTitle title="Check-in semanal" />
      <CheckinReminderCard />
      <SectionTitle title="Calorias" />
      <FoodReminderCard />
      <SectionTitle title="Passos e sono" />
      <DailyReminderCard />
      <SectionTitle title="Corrida" />
      <RunReminderCard />
      <SectionTitle title="Água" />
      <ListRow icon="water-outline" title="Lembretes de água" detail="Janela e meta de copos" onPress={() => nav.navigate('Water')} />
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md },
});
