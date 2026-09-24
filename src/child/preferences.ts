import type { ContentPack, WorldDefinition } from '@/data/model/content';

export interface ChildPreferences {
  selectedWorldId: string | null;
}

export function emptyPreferences(): ChildPreferences {
  return { selectedWorldId: null };
}

export function normalizePreferences(value: unknown): ChildPreferences {
  if (value && typeof value === 'object') {
    const selected = (value as { selectedWorldId?: unknown }).selectedWorldId;
    if (typeof selected === 'string' && selected.length > 0) {
      return { selectedWorldId: selected };
    }
    if (selected === null) {
      return { selectedWorldId: null };
    }
  }
  return emptyPreferences();
}

export function selectedWorldFor(
  pack: Pick<ContentPack, 'worlds'>,
  preferences: ChildPreferences,
): WorldDefinition | null {
  if (pack.worlds.length === 0) {
    return null;
  }
  const preferred = pack.worlds.find((world) => world.id === preferences.selectedWorldId);
  return preferred ?? pack.worlds[0];
}
