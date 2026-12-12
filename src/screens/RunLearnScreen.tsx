import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ListRow from '../components/ListRow';
import ScreenContainer from '../components/ScreenContainer';
import Text from '../components/Text';
import { RootStackParamList } from '../navigation/types';
import { RUN_LEARN } from '../constants/runLearn';
import { spacing } from '../theme';

export default function RunLearnScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <ScreenContainer title="" stack>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text variant="title">Aprender corrida</Text>
        <Text variant="caption" tone="muted" style={styles.gap}>
          Textos curtos, com a fonte no fim de cada um.
        </Text>
        {RUN_LEARN.map((t) => (
          <ListRow key={t.id} icon={t.icon} title={t.title} onPress={() => nav.navigate('RunLearnDetail', { id: t.id })} />
        ))}
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  end: { height: spacing.xl },
});
