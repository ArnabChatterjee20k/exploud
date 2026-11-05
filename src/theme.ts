// Tokens from DESIGN-x.ai.md: near-black canvas, hairline cards, pill buttons, weight 400 only,
// Inter (Universal Sans substitute) + Geist Mono uppercase eyebrows. Dark only, no shadows.
import type { TextStyle } from 'react-native';

export const colors = {
  primary: '#ffffff',
  onPrimary: '#0a0a0a',
  ink: '#ffffff',
  body: '#dadbdf',
  mute: '#7d8187',
  hairline: '#212327',
  pillBorder: 'rgba(255, 255, 255, 0.25)',
  canvas: '#0a0a0a',
  canvasSoft: '#1a1c20',
  canvasCard: '#191919',
  canvasMid: '#363a3f',
  sunset: '#ff7a17',
  sunsetSoft: '#ffc285',
  twilight: '#c4b5fd',
  breeze: '#a0c3ec',
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 32, '3xl': 48, '4xl': 64 };
export const radius = { sm: 8, pill: 9999 };

// Fonts are embedded at build time by the expo-font plugin (app.json); Android uses the file name.
const sans = 'Inter_400Regular';
const mono = 'GeistMono_400Regular';

export const type = {
  displayMd: { fontFamily: sans, fontSize: 48, lineHeight: 48, letterSpacing: -1.2, color: colors.ink },
  displaySm: { fontFamily: sans, fontSize: 32, lineHeight: 36, letterSpacing: -0.6, color: colors.ink },
  displayXs: { fontFamily: sans, fontSize: 20, lineHeight: 28, color: colors.ink },
  bodyLg: { fontFamily: sans, fontSize: 18, lineHeight: 28, color: colors.body },
  bodyMd: { fontFamily: sans, fontSize: 16, lineHeight: 24, color: colors.ink },
  bodySm: { fontFamily: sans, fontSize: 14, lineHeight: 20, color: colors.body },
  captionMono: { fontFamily: mono, fontSize: 14, lineHeight: 20, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.ink },
  captionMonoSm: { fontFamily: mono, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.mute },
  button: { fontFamily: sans, fontSize: 14, lineHeight: 20, color: colors.ink },
} satisfies Record<string, TextStyle>;

export const fonts = { sans, mono };
