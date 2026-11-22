import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';

type Props = { title: string; children?: React.ReactNode; bottomInset?: boolean };

export default function ScreenContainer({ title, children, bottomInset = false }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={bottomInset ? ['top', 'bottom'] : ['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  title: { color: colors.text, fontSize: 30, fontWeight: '800' },
  body: { flex: 1, paddingHorizontal: spacing.md },
});
