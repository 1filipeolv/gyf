import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, tints } from '../theme';
import Button from './Button';
import Text from './Text';

type Props = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({ icon, title, hint, actionLabel, onAction }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Ionicons name={icon} size={34} color={colors.primary} />
      </View>
      <Text variant="subtitle" style={styles.center}>
        {title}
      </Text>
      {!!hint && (
        <Text variant="caption" tone="muted" style={styles.center}>
          {hint}
        </Text>
      )}
      {!!actionLabel && !!onAction && <Button title={actionLabel} onPress={onAction} variant="secondary" style={styles.btn} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.sm },
  circle: { width: 72, height: 72, borderRadius: 36, backgroundColor: tints.primary, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  btn: { alignSelf: 'stretch', marginTop: spacing.sm },
});
