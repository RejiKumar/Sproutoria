import type { ContentPack } from '@/data/model/content';

export type PremiumKind = 'game' | 'character';

export interface PremiumItem {
  id: string;
  kind: PremiumKind;
  name: string;
}

export function premiumItems(pack: ContentPack): PremiumItem[] {
  const items: PremiumItem[] = [];
  for (const game of pack.games) {
    if (game.premium === true) {
      items.push({ id: game.id, kind: 'game', name: game.name });
    }
  }
  for (const character of pack.characters) {
    if (character.premium === true) {
      items.push({ id: character.id, kind: 'character', name: character.name });
    }
  }
  return items;
}

export function isPremiumGame(pack: ContentPack, gameId: string): boolean {
  return premiumItems(pack).some((item) => item.kind === 'game' && item.id === gameId);
}
