import React from 'react';
import { Text as RNText, TextProps } from 'react-native';
import { colors, typography } from '../theme';

export type TextVariant = keyof typeof typography;
export type TextTone = 'text' | 'muted' | 'primary' | 'success' | 'warning' | 'danger';

type Props = TextProps & { variant?: TextVariant; tone?: TextTone };

export default function Text({ variant = 'body', tone = 'text', style, ...rest }: Props) {
  return <RNText {...rest} style={[typography[variant], { color: tone === 'primary' ? colors.primaryLight : colors[tone] }, style]} />;
}
