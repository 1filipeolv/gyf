import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { haptic } from '../utils/haptics';
import { parseNum } from '../utils/workout';
import { colors, radius, spacing, touch } from '../theme';
import Text from './Text';

type Props = {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  placeholder?: string;
};

const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

export default function NumberField({ label, value, onChangeText, step = 1, min = 0, max, unit, placeholder }: Props) {
  const move = (dir: 1 | -1) => {
    const next = Math.min(max ?? Infinity, Math.max(min, parseNum(value) + dir * step));
    haptic.select();
    onChangeText(next ? fmt(next) : min > 0 ? fmt(min) : '');
  };

  return (
    <View style={styles.wrap}>
      {!!label && (
        <Text variant="label" tone="muted" style={styles.label}>
          {label}
        </Text>
      )}
      <View style={styles.row}>
        <Pressable onPress={() => move(-1)} style={styles.step} accessibilityLabel="Diminuir">
          <Ionicons name="remove" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.center}>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            keyboardType="decimal-pad"
            placeholder={placeholder ?? '0'}
            placeholderTextColor={colors.muted}
            style={styles.input}
            selectTextOnFocus
          />
          {!!unit && (
            <Text variant="caption" tone="muted" style={styles.unit}>
              {unit}
            </Text>
          )}
        </View>
        <Pressable onPress={() => move(1)} style={styles.step} accessibilityLabel="Aumentar">
          <Ionicons name="add" size={26} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { marginBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  step: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    height: touch.min,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: { color: colors.text, fontSize: 26, fontWeight: '700', textAlign: 'center', minWidth: 80, padding: 0 },
  unit: { marginTop: -2 },
});
