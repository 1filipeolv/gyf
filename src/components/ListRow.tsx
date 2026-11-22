import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, tints } from '../theme';
import Text from './Text';

type Props = {
  title: string;
  detail?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  onPress?: () => void;
  chevron?: boolean;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function ListRow({ title, detail, icon, onPress, chevron, right, style }: Props) {
  const showChevron = chevron ?? !!onPress;
  const body = (
    <>
      {!!icon && (
        <View style={styles.icon}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
      )}
      <View style={styles.texts}>
        <Text variant="body" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {!!detail && (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {detail}
          </Text>
        )}
      </View>
      {right}
      {showChevron && <Ionicons name="chevron-forward" size={20} color={colors.muted} />}
    </>
  );
  if (!onPress) return <View style={[styles.row, style]}>{body}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed, style]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.compact,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  pressed: { opacity: 0.8 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: tints.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { fontWeight: '600' },
});
