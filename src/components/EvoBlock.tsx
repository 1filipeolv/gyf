import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import Text from './Text';
import { colors, spacing } from '../theme';

type Props = { icon: keyof typeof Ionicons.glyphMap; title: string; summary: string; open?: boolean; children: React.ReactNode };

export default function EvoBlock({ icon, title, summary, open: initial = false, children }: Props) {
  const [open, setOpen] = useState(initial);
  return (
    <Card>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.head} accessibilityRole="button" accessibilityLabel={`${title}. ${summary}`}>
        <Ionicons name={icon} size={22} color={colors.primaryLight} />
        <View style={styles.flex}>
          <Text variant="label">{title}</Text>
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {summary}
          </Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
      </Pressable>
      {open && <View style={styles.body}>{children}</View>}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  flex: { flex: 1 },
  body: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
