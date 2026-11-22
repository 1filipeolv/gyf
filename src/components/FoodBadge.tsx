import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from './Text';
import { FOOD_BADGE_LABEL, FoodBadge as Kind } from '../utils/foodStatus';
import { colors, radius, spacing, tints } from '../theme';

const look: Record<Kind, { fg: string; bg: string; border: string }> = {
  pending: { fg: colors.muted, bg: 'transparent', border: colors.border },
  ok: { fg: colors.success, bg: tints.success, border: colors.success },
  late: { fg: colors.primaryLight, bg: tints.primary, border: colors.primary },
  over: { fg: colors.warning, bg: tints.warning, border: colors.warning },
};

type Props = { kind: Kind; late?: boolean };

export default function FoodBadge({ kind, late }: Props) {
  const l = look[kind];
  return (
    <View style={[styles.pill, { backgroundColor: l.bg, borderColor: l.border }]}>
      {(kind === 'late' || (kind === 'over' && late)) && <Ionicons name="time-outline" size={13} color={l.fg} />}
      <Text variant="caption" style={{ color: l.fg, fontWeight: '600' }}>
        {FOOD_BADGE_LABEL[kind]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.compact,
    paddingVertical: 3,
  },
});
