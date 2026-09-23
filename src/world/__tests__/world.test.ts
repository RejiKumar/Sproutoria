import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import {
  buildWorldState,
  isLocked,
  itemsByZone,
  itemsForWorld,
  rewardsUsedByWorld,
  zonesForWorld,
} from '@/world/world';

function pack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'test', locale: 'en' },
    skills: [],
    worlds: [{ id: 'world-1', name: 'Grove' }],
    games: [],
    levels: [],
    questions: [],
    rewards: [
      { id: 'reward-a', kind: 'badge', name: 'A' },
      { id: 'reward-b', kind: 'badge', name: 'B' },
    ],
    characters: [],
    items: [
      { id: 'item-1', worldId: 'world-1', kind: 'plant', name: 'Seed', zone: 'meadow' },
      {
        id: 'item-2',
        worldId: 'world-1',
        kind: 'lamp',
        name: 'Lamp',
        zone: 'meadow',
        unlockRewardId: 'reward-a',
      },
      {
        id: 'item-3',
        worldId: 'world-1',
        kind: 'arch',
        name: 'Arch',
        zone: 'garden',
        unlockRewardId: 'reward-b',
      },
      { id: 'other-world-item', worldId: 'world-2', kind: 'rock', name: 'Rock', zone: 'default' },
    ],
    achievements: [],
    assets: [],
  };
}

describe('world helpers', () => {
  it('filters items to a single world in pack order', () => {
    expect(itemsForWorld(pack(), 'world-1').map((item) => item.id)).toEqual([
      'item-1',
      'item-2',
      'item-3',
    ]);
  });

  it('derives zones in first-seen order with a default for none', () => {
    expect(zonesForWorld(pack(), 'world-1')).toEqual(['meadow', 'garden']);
  });

  it('groups items by zone in pack order', () => {
    const grouped = itemsByZone(pack(), 'world-1');
    expect(Array.from(grouped.keys())).toEqual(['meadow', 'garden']);
    expect(grouped.get('meadow')?.map((item) => item.id)).toEqual(['item-1', 'item-2']);
    expect(grouped.get('garden')?.map((item) => item.id)).toEqual(['item-3']);
  });

  it('flags an item as locked only when its unlock reward is not collected', () => {
    const source = pack();
    const item = source.items.find((entry) => entry.id === 'item-2') as (typeof source.items)[0];
    expect(isLocked(item, [])).toBe(true);
    expect(isLocked(item, ['reward-x'])).toBe(true);
    expect(isLocked(item, ['reward-a'])).toBe(false);
  });

  it('never locks an item without an unlock reward', () => {
    const source = pack();
    const item = source.items.find((entry) => entry.id === 'item-1') as (typeof source.items)[0];
    expect(isLocked(item, [])).toBe(false);
  });

  it('builds a world state with per-zone tiles and counts', () => {
    const state = buildWorldState(pack(), 'world-1', ['reward-a']);
    expect(state.placedCount).toBe(2);
    expect(state.totalCount).toBe(3);
    expect(state.zones.map((zone) => zone.zone)).toEqual(['meadow', 'garden']);
    expect(state.zones[0].items.map((tile) => [tile.item.id, tile.locked])).toEqual([
      ['item-1', false],
      ['item-2', false],
    ]);
    expect(state.zones[1].items.map((tile) => [tile.item.id, tile.locked])).toEqual([
      ['item-3', true],
    ]);
  });

  it('returns an empty state for a world with no items', () => {
    const state = buildWorldState(pack(), 'world-missing', []);
    expect(state).toEqual({ zones: [], placedCount: 0, totalCount: 0 });
  });

  it('lists only the rewards referenced by a world', () => {
    expect(rewardsUsedByWorld(pack(), 'world-1')).toEqual(['reward-a', 'reward-b']);
    expect(rewardsUsedByWorld(pack(), 'world-missing')).toEqual([]);
  });
});
