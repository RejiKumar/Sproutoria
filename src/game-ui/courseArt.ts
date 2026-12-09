import { ImageSourcePropType } from 'react-native';

/**
 * Metro requires build-time literal `require(...)` calls, so the illustrated
 * course art is declared in a static registry. Art is picked deterministically
 * from the game or skill so the reference-style cards always show monsters.
 */
export const COURSE_ART = {
  monsters: require('../../assets/questions/monsters-4.png'),
  berries: require('../../assets/questions/berries-3.png'),
  stars: require('../../assets/questions/stars-5.png'),
  horns: require('../../assets/questions/horns-3.png'),
  eye: require('../../assets/questions/monster-eye.png'),
  numbers: require('../../assets/questions/numbers-1-5.png'),
  shapes: require('../../assets/questions/shapes-circle-square-circle.png'),
} as const;

export type CourseArtKey = keyof typeof COURSE_ART;

const ART_CYCLE: CourseArtKey[] = ['monsters', 'stars', 'berries', 'horns', 'shapes'];

function hash(seed: string): number {
  let total = 0;
  for (const char of seed) {
    total = (total * 31 + char.charCodeAt(0)) % 100000;
  }
  return total;
}

/** Stable illustration choice for a game, course, or skill id. */
export function courseArtFor(seed: string): ImageSourcePropType {
  return COURSE_ART[ART_CYCLE[hash(seed) % ART_CYCLE.length]];
}
