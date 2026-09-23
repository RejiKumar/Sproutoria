export const palette = {
  night: '#17113B',
  atmosphere: '#221A52',
  surface: '#2C2361',
  surfaceMuted: '#3A3170',
  brandGreen: '#3FA66B',
  sky: '#5EA8FF',
  sun: '#FFC24B',
  berry: '#FF7A90',
  grape: '#A78BFA',
  leaf: '#58C98D',
  text: '#F4F1FF',
  textMuted: '#B8B1D9',
  border: '#4A4177',
  danger: '#FF6B6B',
  white: '#FFFFFF',
} as const;

export type PaletteColor = keyof typeof palette;
