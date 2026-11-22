import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { spacing } from '../theme';
import Text from './Text';

type Props = { title: string; action?: { label: string; onPress: () => void } };

export default function SectionTitle({ title, action }: Props) {
  return (
    <View style={styles.row}>
      <Text variant="subtitle">{title}</Text>
      {!!action && (
        <Pressable onPress={action.onPress} hitSlop={10}>
          <Text variant="label" tone="primary">
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm },
});
