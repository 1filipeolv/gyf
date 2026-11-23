import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';
import Avatar from './Avatar';
import Text from './Text';

export type HeaderAction = {
  label: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
};

type Props = { title: string; subtitle?: string; action?: HeaderAction; avatar?: boolean };

export default function ScreenHeader({ title, subtitle, action, avatar = false }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text variant="display" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {title}
        </Text>
        {!!subtitle && (
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
        )}
      </View>
      {!!action && (
        <Pressable onPress={action.onPress} style={styles.action} hitSlop={8}>
          {!!action.icon && <Ionicons name={action.icon} size={20} color={colors.primary} />}
          <Text variant="label" tone="primary">
            {action.label}
          </Text>
        </Pressable>
      )}
      {avatar && <Avatar />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  texts: { flex: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 56 },
});
