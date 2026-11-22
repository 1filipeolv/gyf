import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadow, spacing, tints } from '../theme';

type Props = {
  variant?: 'default' | 'highlight' | 'warning';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

export default function Card({ variant = 'default', onPress, style, children }: Props) {
  const base = [styles.card, variant === 'highlight' && styles.highlight, variant === 'warning' && styles.warning, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  highlight: { backgroundColor: colors.surfaceAlt, borderColor: colors.primary, ...shadow.card },
  warning: { backgroundColor: tints.warning, borderColor: colors.warning },
  pressed: { opacity: 0.8 },
});
