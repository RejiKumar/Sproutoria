export const palette = {
  night: '#17113B',
  nightDeep: '#0E0926',
  nightMid: '#1C1447',
  atmosphere: '#221A52',
  atmosphereLight: '#2E2361',
  surface: '#2C2361',
  surfaceMuted: '#3A3170',
  day: '#F7F4FF',
  dayAlt: '#EEE9FB',
  paper: '#FFFFFF',
  paperMuted: '#E9E2F7',
  ink: '#241A4E',
  inkMuted: '#6A6392',
  hazy: '#D6CBF0',
  dangerDeep: '#BE2E3E',
  brandGreen: '#3FA66B',
  sky: '#5EA8FF',
  skyDeep: '#2F6FE0',
  skySoft: '#8CC3FF',
  sun: '#FFC24B',
  sunSoft: '#FFD98A',
  berry: '#FF7A90',
  berrySoft: '#FFA8B7',
  grape: '#A78BFA',
  grapeSoft: '#C4B5FD',
  leaf: '#58C98D',
  leafSoft: '#8BE3B4',
  gold: '#FFD24D',
  silver: '#C9C3E4',
  text: '#F4F1FF',
  textMuted: '#B8B1D9',
  border: '#4A4177',
  danger: '#FF8080',
  white: '#FFFFFF',

  /**
   * Adventure-game atmosphere, sampled from the golden UI reference: deep navy
   * panels, a blue-to-purple vertical gradient, and the bright accents used by
   * the illustrated monsters, collectibles, and level nodes.
   */
  gameAbyss: '#101A33',
  gameNavy: '#223963',
  gameNavyLight: '#2E4A80',
  gameGlow: '#42659B',
  gameSteel: '#3C5C94',
  gameBlue: '#29518F',
  gameBlueBright: '#55ACEA',
  gamePurple: '#24174C',
  gameViolet: '#442B6D',
  gameMagenta: '#70378A',
  gameDeep: '#1A1237',
  gameGold: '#FFCE82',
  gameCoral: '#E78187',
  gameOrange: '#E98F55',
  gameCyan: '#29AAC7',
  gameMint: '#5FB2C0',
  gameLime: '#96B23F',
  gamePink: '#D85D8B',
  gameLavender: '#D2D0F1',
  gameSnow: '#F6F3FA',
  gameInk: '#6A6392',

  /**
   * Sproutoria world accents. Warm storybook tones layered over the existing dark adventure
   * atmosphere: the atmosphere stays dark so the established contrast and depth survive, while the
   * places the child visits carry the warmth. These are the raw values; surfaces resolve them
   * through the semantic roles in `colors`.
   */
  sproutMeadow: '#4FB477',
  sproutMeadowDeep: '#2F8A58',
  sproutMeadowSoft: '#8BE0AC',
  sproutBlossom: '#FF8FA8',
  sproutBlossomSoft: '#FFB9C7',
  sproutEmber: '#FFA94D',
  sproutEmberSoft: '#FFCB8E',
  sproutPond: '#3FC1C9',
  sproutPondSoft: '#8ADFE4',
  sproutStone: '#7C77AB',
  sproutStoneSoft: '#A6A2C9',
} as const;

export type PaletteColor = keyof typeof palette;
