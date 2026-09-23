import type { ContentPack, WorldItemDefinition } from '@/data/model/content';

export interface WorldTile {
  item: WorldItemDefinition;
  locked: boolean;
}

export interface WorldZone {
  zone: string;
  items: WorldTile[];
}

export interface WorldState {
  zones: WorldZone[];
  placedCount: number;
  totalCount: number;
}

export function itemsForWorld(pack: ContentPack, worldId: string): WorldItemDefinition[] {
  return pack.items.filter((item) => item.worldId === worldId);
}

export function zonesForWorld(pack: ContentPack, worldId: string): string[] {
  const seen = new Set<string>();
  const zones: string[] = [];
  for (const item of itemsForWorld(pack, worldId)) {
    const zone = item.zone ?? 'default';
    if (!seen.has(zone)) {
      seen.add(zone);
      zones.push(zone);
    }
  }
  return zones;
}

export function itemsByZone(
  pack: ContentPack,
  worldId: string,
): Map<string, WorldItemDefinition[]> {
  const grouped = new Map<string, WorldItemDefinition[]>();
  for (const item of itemsForWorld(pack, worldId)) {
    const zone = item.zone ?? 'default';
    const entries = grouped.get(zone);
    if (entries) {
      entries.push(item);
    } else {
      grouped.set(zone, [item]);
    }
  }
  return grouped;
}

export function isLocked(item: WorldItemDefinition, collectedRewardIds: string[]): boolean {
  if (!item.unlockRewardId) {
    return false;
  }
  return !collectedRewardIds.includes(item.unlockRewardId);
}

export function buildWorldState(
  pack: ContentPack,
  worldId: string,
  collectedRewardIds: string[],
): WorldState {
  const grouped = itemsByZone(pack, worldId);
  const zones: WorldZone[] = zonesForWorld(pack, worldId).map((zone) => ({
    zone,
    items: (grouped.get(zone) ?? []).map((item) => ({
      item,
      locked: isLocked(item, collectedRewardIds),
    })),
  }));
  const all = zones.flatMap((zone) => zone.items);
  return {
    zones,
    placedCount: all.filter((tile) => !tile.locked).length,
    totalCount: all.length,
  };
}

export function rewardsUsedByWorld(pack: ContentPack, worldId: string): string[] {
  const used: string[] = [];
  const seen = new Set<string>();
  for (const item of itemsForWorld(pack, worldId)) {
    if (item.unlockRewardId && !seen.has(item.unlockRewardId)) {
      seen.add(item.unlockRewardId);
      used.push(item.unlockRewardId);
    }
  }
  return used;
}
