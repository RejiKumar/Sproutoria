import { describe, expect, it, beforeEach } from '@jest/globals';

import type { SessionResult } from '@/game/types';
import { useWorldStore, collectResultRewards } from '@/state/worldStore';

beforeEach(() => {
  useWorldStore.setState({ collectedRewardIds: [] });
});

describe('useWorldStore', () => {
  it('starts with an empty collection', () => {
    expect(useWorldStore.getState().collectedRewardIds).toEqual([]);
    expect(useWorldStore.getState().hasReward('reward-a')).toBe(false);
  });

  it('collects new reward ids', () => {
    useWorldStore.getState().collectRewards(['reward-a', 'reward-b']);
    expect(useWorldStore.getState().collectedRewardIds).toEqual(['reward-a', 'reward-b']);
    expect(useWorldStore.getState().hasReward('reward-a')).toBe(true);
  });

  it('unions repeated collections without duplicating', () => {
    useWorldStore.getState().collectRewards(['reward-a']);
    useWorldStore.getState().collectRewards(['reward-b', 'reward-a']);
    useWorldStore.getState().collectRewards(['reward-a']);
    expect(useWorldStore.getState().collectedRewardIds.sort()).toEqual(['reward-a', 'reward-b']);
  });

  it('keeps an empty collection unchanged', () => {
    useWorldStore.getState().collectRewards(['reward-a']);
    useWorldStore.getState().collectRewards([]);
    expect(useWorldStore.getState().collectedRewardIds).toEqual(['reward-a']);
  });
});

describe('collectResultRewards', () => {
  it('collects reward ids from a completed session result', () => {
    useWorldStore.getState().collectRewards(['reward-b']);
    const result = {
      gameId: 'game-1',
      gameName: 'Counting',
      levelId: 'level-1',
      levelOrder: 1,
      attempts: [],
      score: 100,
      accuracy: 1,
      rewarded: [
        { id: 'reward-a', kind: 'badge', name: 'Buddy' },
        { id: 'reward-b', kind: 'badge', name: 'Old' },
      ],
    } as unknown as SessionResult;
    collectResultRewards(result, useWorldStore.getState().collectRewards);
    expect(useWorldStore.getState().collectedRewardIds.sort()).toEqual(['reward-a', 'reward-b']);
  });

  it('does nothing when the result is missing or has no rewards', () => {
    useWorldStore.getState().collectRewards(['reward-a']);
    collectResultRewards(undefined, useWorldStore.getState().collectRewards);
    expect(useWorldStore.getState().collectedRewardIds).toEqual(['reward-a']);
  });
});
