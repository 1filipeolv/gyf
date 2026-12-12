import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { haptic } from '../utils/haptics';
import { colors, radius, spacing, tints, touch } from '../theme';
import Text from './Text';

type Props = { min: number; max: number; value: number | null; onChange: (n: number) => void; perRow?: number };

export default function Scale({ min, max, value, onChange, perRow = 6 }: Props) {
  const items = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const gap = spacing.sm;
  return (
    <View style={[styles.wrap, { gap }]}>
      {items.map((n) => (
        <Pressable
          key={n}
          accessibilityRole="button"
          accessibilityLabel={String(n)}
          accessibilityState={{ selected: value === n }}
          onPress={() => {
            haptic.select();
            onChange(n);
          }}
          style={[styles.item, { width: `${100 / perRow - 2.5}%` }, value === n && styles.on]}
        >
          <Text variant="subtitle" tone={value === n ? 'text' : 'muted'}>
            {n}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  item: { height: touch.min, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: tints.primaryStrong, borderColor: colors.primary },
});
