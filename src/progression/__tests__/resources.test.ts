import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import {
  gameResources,
  placedRewardIds,
  previewStars,
  rewardValue,
  worldResources,
} from '@/progression/resources';
import { emptyProgression, type ProgressionState } from '@/progression/types';

import { buildPack } from './fixtures';

/** buildPack has reward-a (badge) and reward-b (collectible). */
function packWithRewards(): ContentPack {
  const pack = buildPack();
  return {
    ...pack,
    rewards: [
      { id: 'reward-a', kind: 'badge', name: 'Buddy' },
      { id: 'reward-b', kind: 'collectible', name: 'Coin', value: 1 },
      { id: 'reward-gem', kind: 'currency', name: 'Gem', value: 5 },
      { id: 'reward-gem2', kind: 'currency', name: 'Gem 2' },
      { id: 'reward-gem3', kind: 'currency', name: 'Gem 3', value: 2.7 },
      { id: 'reward-bag', kind: 'collectible', name: 'Bag', value: 3 },
    ],
  };
}

function stateWith(overrides: Partial<ProgressionState>): ProgressionState {
  return { ...emptyProgression(), ...overrides };
}

describe('rewardValue', () => {
  it('uses the content value when present', () => {
    expect(rewardValue({ id: 'r', kind: 'currency', name: 'n', value: 5 })).toBe(5);
  });

  it('defaults to 1 when the value is missing or invalid', () => {
    expect(rewardValue({ id: 'r', kind: 'currency', name: 'n' })).toBe(1);
    expect(rewardValue(undefined)).toBe(1);
    expect(rewardValue({ id: 'r', kind: 'currency', name: 'n', value: Number.NaN })).toBe(1);
    expect(
      rewardValue({ id: 'r', kind: 'currency', name: 'n', value: Number.POSITIVE_INFINITY }),
    ).toBe(1);
  });

  it('never returns a negative or fractional value', () => {
    expect(rewardValue({ id: 'r', kind: 'currency', name: 'n', value: -3 })).toBe(0);
    expect(rewardValue({ id: 'r', kind: 'currency', name: 'n', value: 2.7 })).toBe(2);
  });
});

describe('worldResources', () => {
  const pack = packWithRewards();

  it('reads stars and points straight from progression, so screens cannot disagree', () => {
    const state = stateWith({ totalStars: 42, totalXp: 120 });
    const resources = worldResources(pack, state, 'world-1');
    expect(resources.stars).toBe(42);
    expect(resources.points).toBe(120);
  });

  it('sums currency rewards as diamonds using their content value', () => {
    const state = stateWith({ collectedRewardIds: ['reward-gem', 'reward-gem2', 'reward-gem3'] });
    // 5 + default 1 + truncated 2
    expect(worldResources(pack, state, 'world-1').diamonds).toBe(8);
  });

  it('counts collectible rewards as gifts and ignores other kinds', () => {
    const state = stateWith({ collectedRewardIds: ['reward-a', 'reward-b', 'reward-bag'] });
    const resources = worldResources(pack, state, 'world-1');
    // badge ignored, collectible 1 + 3
    expect(resources.gifts).toBe(4);
  });

  it('ignores reward ids that are not in the content pack', () => {
    const state = stateWith({ collectedRewardIds: ['reward-missing', 'reward-gem'] });
    expect(worldResources(pack, state, 'world-1').diamonds).toBe(5);
  });

  it('returns zeroed resources for a new child', () => {
    expect(worldResources(pack, emptyProgression(), 'world-1')).toEqual({
      stars: 0,
      points: 0,
      diamonds: 0,
      gifts: 0,
      spentGifts: 0,
    });
  });

  it('is identical for the same state regardless of world or placement arguments', () => {
    // World and Progress both call this with the same state; only World knows about placed items, so
    // the un-placed call must match the placed call when nothing is placed.
    const state = stateWith({ totalStars: 3, collectedRewardIds: ['reward-b'] });
    expect(worldResources(pack, state, 'world-1')).toEqual(worldResources(pack, state, null));
  });

  it('subtracts gifts consumed by a placed world item', () => {
    const packWithItem: ContentPack = {
      ...pack,
      items: [
        {
          id: 'item-lamp',
          worldId: 'world-1',
          kind: 'lamp',
          name: 'Lamp',
          unlockRewardId: 'reward-bag',
        },
      ],
    };
    const state = stateWith({ collectedRewardIds: ['reward-bag'] });
    const placed = placedRewardIds('world-1', ['item-lamp']);
    expect([...placed]).toEqual(['item-lamp']);
    const resources = worldResources(packWithItem, state, 'world-1', [...placed]);
    expect(resources.gifts).toBe(0);
    expect(resources.spentGifts).toBe(3);
  });

  it('does not go negative when more items are placed than were collected', () => {
    const packWithItem: ContentPack = {
      ...pack,
      items: [
        {
          id: 'item-lamp',
          worldId: 'world-1',
          kind: 'lamp',
          name: 'Lamp',
          unlockRewardId: 'reward-bag',
        },
      ],
    };
    const state = stateWith({ collectedRewardIds: [] });
    const resources = worldResources(packWithItem, state, 'world-1', ['item-lamp']);
    expect(resources.gifts).toBe(0);
  });
});

describe('placedRewardIds', () => {
  it('is empty when there is no world', () => {
    expect([...placedRewardIds(null, ['item-a'])]).toEqual([]);
  });
});

describe('gameResources', () => {
  it('reads the per-game totals from progression', () => {
    const state = stateWith({
      games: {
        'game-count': { plays: 3, xpEarned: 40, starsEarned: 6, levels: {}, lastPlayedAt: 1 },
      },
    });
    expect(gameResources(state, 'game-count')).toEqual({ points: 40, stars: 6, plays: 3 });
  });

  it('is zeroed for a game that has never been played', () => {
    expect(gameResources(emptyProgression(), 'game-count')).toEqual({
      points: 0,
      stars: 0,
      plays: 0,
    });
  });
});

describe('previewStars', () => {
  it('matches the award bands used by progression rules', () => {
    expect(previewStars(1)).toBe(3);
    expect(previewStars(0.9)).toBe(3);
    expect(previewStars(0.7)).toBe(2);
    expect(previewStars(0.5)).toBe(2);
  });

  it('never previews zero stars, because finishing a session always earns one', () => {
    expect(previewStars(0)).toBe(1);
    expect(previewStars(0.49)).toBe(1);
  });
});
