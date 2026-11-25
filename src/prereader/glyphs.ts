/**
 * Picture clues for answer options, so a child who cannot read yet can still tell options apart.
 * Options are authored words ("three", "red", "dog") or pairs ("rose=red"); anything not listed
 * simply has no picture and is still spoken aloud.
 */
const GLYPHS: Record<string, string> = {
  // numbers
  one: '1️⃣',
  two: '2️⃣',
  three: '3️⃣',
  four: '4️⃣',
  five: '5️⃣',
  // colours
  red: '🔴',
  blue: '🔵',
  green: '🟢',
  yellow: '🟡',
  orange: '🟠',
  purple: '🟣',
  black: '⚫',
  white: '⚪',
  pink: '🌸',
  // shapes and sky
  circle: '⭕',
  square: '🟦',
  triangle: '🔺',
  star: '⭐',
  moon: '🌙',
  sun: '☀️',
  // nature
  leaf: '🍃',
  flower: '🌼',
  sunflower: '🌻',
  rose: '🌹',
  tulip: '🌷',
  tree: '🌳',
  water: '💧',
  rock: '🪨',
  stone: '🪨',
  ice: '🧊',
  snow: '❄️',
  sand: '🏖️',
  // animals
  dog: '🐶',
  cat: '🐱',
  duck: '🦆',
  bird: '🐦',
  bee: '🐝',
  owl: '🦉',
  frog: '🐸',
  fish: '🐟',
  lion: '🦁',
  rabbit: '🐰',
  snake: '🐍',
  whale: '🐋',
  eagle: '🦅',
  butterfly: '🦋',
  // food and things
  apple: '🍎',
  banana: '🍌',
  carrot: '🥕',
  milk: '🥛',
  juice: '🧃',
  book: '📖',
  ball: '⚽',
  shoe: '👟',
  hat: '🎩',
  car: '🚗',
  plane: '✈️',
  cup: '☕',
  spoon: '🥄',
  // directions and sizes
  up: '⬆️',
  down: '⬇️',
  big: '🐘',
  small: '🐜',
  hop: '🐇',
  // weather and time
  cold: '🥶',
  warm: '🌤️',
  morning: '🌅',
  night: '🌙',
  summer: '🏖️',
  winter: '⛄',
  spring: '🌱',
};

/** Words that read more naturally aloud than their authored form. */
function plainWords(text: string): string {
  return text.replace(/-/g, ' ');
}

export function optionGlyph(option: string): string | null {
  const parts = option.split('=').map((part) => part.trim().toLowerCase());
  const glyphs = parts
    .map((part) => GLYPHS[part])
    .filter((glyph): glyph is string => Boolean(glyph));
  return glyphs.length > 0 ? glyphs.join(' ') : null;
}

/** What the voice says for an option: pairs read as "rose and red". */
export function spokenOption(option: string): string {
  return plainWords(
    option
      .split('=')
      .map((part) => part.trim())
      .join(' and '),
  );
}
