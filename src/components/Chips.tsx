import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '../theme';
import Chip from './Chip';

type Opt<T extends string> = { key: T; label: string };
type Props<T extends string> = { options: Opt<T>[]; value: T; onChange: (k: T) => void };

export default function Chips<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.wrap}>
      {options.map((o) => (
        <Chip key={o.key} label={o.label} selected={value === o.key} onPress={() => onChange(o.key)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 0, marginBottom: spacing.md },
});
