import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { haptic } from '../utils/haptics';
import { MODE_LABELS } from '../utils/runUi';
import { colors, radius, spacing, tints, touch } from '../theme';
import Text from './Text';

export type TrainMode = 'workout' | 'run' | 'week';

type Props = { mode: TrainMode; onChange: (m: TrainMode) => void };

export default function ModeSwitch({ mode, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {(['workout', 'run', 'week'] as TrainMode[]).map((m) => (
        <Pressable
          key={m}
          accessibilityRole="button"
          accessibilityState={{ selected: mode === m }}
          onPress={() => {
            if (m !== mode) {
              haptic.select();
              onChange(m);
            }
          }}
          style={[styles.item, mode === m && styles.on]}
        >
          <Text variant="subtitle" tone={mode === m ? 'text' : 'muted'}>
            {MODE_LABELS[m]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.xs, gap: spacing.xs, marginBottom: spacing.md },
  item: { flex: 1, height: touch.min - spacing.sm, minHeight: 48, borderRadius: radius.md - 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  on: { backgroundColor: tints.primaryStrong, borderColor: colors.primary },
});
