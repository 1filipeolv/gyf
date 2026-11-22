import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { haptic } from '../utils/haptics';
import { colors, radius, spacing, touch } from '../theme';
import Text from './Text';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'lg' | 'xl';
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  style?: StyleProp<ViewStyle>;
};

const palette = {
  primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
  secondary: { bg: 'transparent', fg: colors.text, border: colors.primary },
  ghost: { bg: 'transparent', fg: colors.text, border: colors.border },
  danger: { bg: colors.danger, fg: colors.onDanger, border: colors.danger },
};

export default function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  size = 'lg',
  icon,
  style,
}: Props) {
  const p = palette[variant];
  const off = !!disabled || !!loading;
  return (
    <Pressable
      onPress={() => {
        haptic.light();
        onPress();
      }}
      disabled={off}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        { height: size === 'xl' ? touch.workout : touch.min, backgroundColor: p.bg, borderColor: p.border },
        { opacity: disabled ? 0.45 : pressed || loading ? 0.75 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.content}>
          {!!icon && <Ionicons name={icon} size={20} color={p.fg} />}
          <Text variant="subtitle" style={{ color: p.fg, fontWeight: '700' }}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
