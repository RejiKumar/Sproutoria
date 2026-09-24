import { describe, expect, it } from '@jest/globals';

import type { CharacterDefinition } from '@/data/model/content';
import { characterForAvatar } from '@/character/map';

const characters: CharacterDefinition[] = [
  { id: 'sprout-flower', name: 'Flower', emblem: '🌸' },
  { id: 'sprout-ladybug', name: 'Ladybug', emblem: '🐞' },
];

describe('characterForAvatar', () => {
  it('finds the bundled character for a matching avatar id', () => {
    const character = characterForAvatar('sprout-ladybug', characters);
    expect(character?.name).toBe('Ladybug');
  });

  it('returns null when no character matches the avatar id', () => {
    expect(characterForAvatar('sprout-sun', characters)).toBeNull();
  });

  it('returns null when the pack has no characters', () => {
    expect(characterForAvatar('sprout-flower', [])).toBeNull();
  });
});
