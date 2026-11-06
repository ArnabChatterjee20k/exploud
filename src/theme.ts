// Exploud design tokens. Dark only: near-black canvas, layered surfaces, white text and one
// sunset accent used sparingly (unread state, primary emphasis). Inter for UI, Geist Mono for
// small uppercase labels. Fonts are embedded by the expo-font plugin; Android names them by file.
import type { TextStyle } from 'react-native';

export const colors = {
  canvas: '#0a0a0a',
  surface: '#141416', // grouped rows, inputs
  surfaceRaised: '#1c1d21', // pressed rows, sheets
  hairline: '#232428',
  ink: '#f5f5f7',
  body: '#c9cacf',
  mute: '#7d8187',
  faint: '#4a4d52',
  accent: '#ff7a17',
  accentSoft: 'rgba(255, 122, 23, 0.14)',
  positive: '#5ec27f',
  danger: '#ff5a52',
  onPrimary: '#0a0a0a',
  primary: '#ffffff',
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, '3xl': 32, '4xl': 48 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 9999 };

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  mono: 'GeistMono_400Regular',
};

export const type = {
  largeTitle: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.ink },
  title: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: colors.ink },
  headline: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.body },
  callout: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.body },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.mute },
  label: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase', color: colors.mute },
  button: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.ink },
} satisfies Record<string, TextStyle>;
