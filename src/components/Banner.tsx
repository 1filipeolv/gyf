import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, tints } from '../theme';
import Text from './Text';

type Kind = 'info' | 'warning' | 'success';

type Props = {
  kind?: Kind;
  title?: string;
  text: string;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
};

const look = {
  info: { icon: 'information-circle', tone: colors.primary, bg: tints.primary },
  warning: { icon: 'alert-circle', tone: colors.warning, bg: tints.warning },
  success: { icon: 'checkmark-circle', tone: colors.success, bg: tints.success },
} as const;

export default function Banner({ kind = 'info', title, text, onDismiss, style }: Props) {
  const l = look[kind];
  return (
    <View style={[styles.box, { backgroundColor: l.bg, borderColor: l.tone }, style]}>
      <Ionicons name={l.icon} size={22} color={l.tone} />
      <View style={styles.texts}>
        {!!title && <Text variant="label">{title}</Text>}
        <Text variant="caption" style={{ color: colors.text }}>
          {text}
        </Text>
      </View>
      {!!onDismiss && (
        <Pressable onPress={onDismiss} hitSlop={12} accessibilityLabel="Fechar">
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.compact,
    marginBottom: spacing.md,
  },
  texts: { flex: 1, gap: 2 },
});
