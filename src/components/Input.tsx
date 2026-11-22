import React, { useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, spacing, touch } from '../theme';
import Text from './Text';

type Props = TextInputProps & { label: string };

export default function Input({ label, style, onFocus, onBlur, ...rest }: Props) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text variant="label" tone="muted" style={styles.label}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, focus && styles.focus, style]}
        autoCapitalize="none"
        onFocus={(e) => {
          setFocus(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          onBlur?.(e);
        }}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: spacing.md,
    height: touch.min,
    fontSize: 16,
  },
  focus: { borderColor: colors.primary },
});
