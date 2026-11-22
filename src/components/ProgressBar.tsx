import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../theme';
import Text from './Text';

type Props = {
  progress: number;
  color?: string;
  height?: number;
  label?: string;
  valueText?: string;
};

export default function ProgressBar({ progress, color = colors.primary, height = 8, label, valueText }: Props) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  return (
    <View style={styles.wrap}>
      {(!!label || !!valueText) && (
        <View style={styles.head}>
          <Text variant="label">{label}</Text>
          <Text variant="caption" tone="muted">
            {valueText}
          </Text>
        </View>
      )}
      <View style={[styles.track, { height, borderRadius: height / 2 }]}>
        <View style={{ width: `${p * 100}%`, height, borderRadius: height / 2, backgroundColor: p >= 1 ? colors.success : color }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.compact },
  head: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  track: { backgroundColor: colors.border, overflow: 'hidden' },
});
