import type { TextStyle } from 'react-native';

export const colors = {
  bg: '#0B0B0F',
  card: '#15151C',
  surface: '#15151C',
  surfaceAlt: '#1D1D27',
  border: '#2A2A36',
  primary: '#7C5CFF',
  primaryDark: '#4A2FC0',
  primaryLight: '#9C86FF',
  text: '#F5F5F7',
  muted: '#9A9AB0',
  success: '#34D399',
  danger: '#F87171',
  warning: '#FBBF24',
  onPrimary: '#FFFFFF',
  onDanger: '#1A0505',
  overlay: 'rgba(0,0,0,0.6)',
};

export const tints = {
  primary: 'rgba(124,92,255,0.14)',
  primaryStrong: 'rgba(124,92,255,0.28)',
  success: 'rgba(52,211,153,0.14)',
  warning: 'rgba(251,191,36,0.14)',
  danger: 'rgba(248,113,113,0.14)',
};

export const spacing = { xs: 4, sm: 8, compact: 12, md: 16, lg: 24, xl: 32 };

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

export const touch = { min: 56, workout: 60 };

export const typography = {
  display: { fontSize: 36, lineHeight: 42, fontWeight: '700' },
  number: { fontSize: 48, lineHeight: 54, fontWeight: '700', fontVariant: ['tabular-nums'] },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  subtitle: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} satisfies Record<string, TextStyle>;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
};
