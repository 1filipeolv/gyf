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
  stack?: boolean;
  avatar?: boolean;
};

export default function ScreenContainer({ title, subtitle, action, children, bottomInset = false, stack = false, avatar = false }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={stack ? [] : bottomInset ? ['top', 'bottom'] : ['top']}>
      {!stack && (
        <View style={styles.header}>
          <ScreenHeader title={title} subtitle={subtitle} action={action} avatar={avatar} />
        </View>
      )}
      <View style={[styles.body, stack && styles.stackBody]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md },
  body: { flex: 1, paddingHorizontal: spacing.md },
  stackBody: { paddingTop: spacing.md },
});
