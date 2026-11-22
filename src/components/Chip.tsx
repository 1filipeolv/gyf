import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, spacing, tints } from '../theme';
import Text from './Text';

type Props = { label: string; selected?: boolean; onPress: () => void };

export default function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={[styles.chip, selected && styles.on]}>
      <Text variant="label" tone={selected ? 'text' : 'muted'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    height: 44,
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  on: { backgroundColor: tints.primaryStrong, borderColor: colors.primary },
});
