import type { CharacterDefinition } from '@/data/model/content';

/**
 * Maps a child avatar id to a bundled character id. Bundled characters are
 * authored to reuse the avatar ids (e.g. `sprout-ladybug`), so resolving is an
 * id match against the content pack's `characters`; avatar ids without a
 * matching character resolve to null and the profile card keeps its badge.
 */
export function characterForAvatar(
  avatarId: string,
  characters: readonly CharacterDefinition[],
): CharacterDefinition | null {
  return characters.find((character) => character.id === avatarId) ?? null;
}
