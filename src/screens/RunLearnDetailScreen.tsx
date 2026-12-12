import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import Banner from '../components/Banner';
import ScreenContainer from '../components/ScreenContainer';
import Text from '../components/Text';
import { RootStackParamList } from '../navigation/types';
import { getLearn } from '../constants/runLearn';
import { colors, spacing } from '../theme';

export default function RunLearnDetailScreen() {
  const { id } = useRoute<RouteProp<RootStackParamList, 'RunLearnDetail'>>().params;
  const topic = getLearn(id);
  if (!topic) {
    return (
      <ScreenContainer title="" stack>
        <Text variant="body" tone="muted">
          Texto não encontrado.
        </Text>
      </ScreenContainer>
    );
  }
  return (
    <ScreenContainer title="" stack>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text variant="label" tone="primary">
          APRENDER
        </Text>
        <Text variant="title" style={styles.title}>
          {topic.title}
        </Text>
        {topic.blocks.map((b, i) => (
          <View key={i} style={styles.block}>
            {!!b.h && (
              <Text variant="subtitle" style={styles.h}>
                {b.h}
              </Text>
            )}
            <Text variant="body" tone={b.h ? 'muted' : undefined}>
              {b.t}
            </Text>
          </View>
        ))}
        {topic.warn && <Banner kind="warning" text="Este texto não é diagnóstico nem tratamento. Se a dor persistir, procure um profissional." />}
        <View style={styles.src}>
          <Text variant="caption" tone="muted">
            Fonte: {topic.source}
          </Text>
          <Text variant="caption" tone="muted">
            Detalhes em docs/pesquisa-corrida.md.
          </Text>
        </View>
        <View style={styles.end} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { marginVertical: spacing.sm },
  block: { marginBottom: spacing.sm },
  h: { marginTop: spacing.sm, marginBottom: 2 },
  src: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.sm, gap: 2 },
  end: { height: spacing.xl },
});
