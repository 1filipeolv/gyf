import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';
import ScreenHeader, { HeaderAction } from './ScreenHeader';

type Props = {
  title: string;
  subtitle?: string;
  action?: HeaderAction;
  children?: React.ReactNode;
  bottomInset?: boolean;
};

export default function ScreenContainer({ title, subtitle, action, children, bottomInset = false }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={bottomInset ? ['top', 'bottom'] : ['top']}>
      <View style={styles.header}>
        <ScreenHeader title={title} subtitle={subtitle} action={action} />
      </View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md },
  body: { flex: 1, paddingHorizontal: spacing.md },
});
