import { beforeEach, describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import type { SessionResult } from '@/game/types';
import { emptyProgression } from '@/progression';
import type { SessionOutcome } from '@/progression/types';
import { useProgressionStore } from '@/state/progressionStore';

const pack: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'test', locale: 'en' },
  skills: [{ id: 'skill-numeracy', key: 'numeracy', name: 'Numeracy' }],
  worlds: [],
  games: [
    { id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: ['skill-numeracy'] },
  ],
  levels: [
    { id: 'count-level-1', gameId: 'game-count', order: 1, questionIds: [] },
    { id: 'count-level-2', gameId: 'game-count', order: 2, questionIds: [] },
  ],
  questions: [],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

describe('useProgressionStore', () => {
  beforeEach(() => {
    useProgressionStore.setState({ isHydrated: true, progress: emptyProgression() });
  });

  it('starts empty and reports not hydrated until storage rehydration', () => {
    useProgressionStore.setState({ progress: emptyProgression(), isHydrated: false });
    expect(useProgressionStore.getState().progress.totalXp).toBe(0);
    expect(useProgressionStore.getState().isHydrated).toBe(false);
    useProgressionStore.getState().setHydrated(true);
    expect(useProgressionStore.getState().isHydrated).toBe(true);
  });

  it('records an outcome and persists the derived progress', () => {
    const outcome: SessionOutcome = {
      gameId: 'game-count',
      levelId: 'count-level-1',
      levelOrder: 1,
      score: 300,
      accuracy: 1,
      correct: 3,
      total: 3,
      rewardedIds: ['reward-a'],
      completedAt: 5,
    };
    useProgressionStore.getState().recordOutcome(outcome, pack);
    const state = useProgressionStore.getState().progress;
    expect(state.totalStars).toBe(3);
    expect(state.games['game-count'].plays).toBe(1);
    expect(state.collectedRewardIds).toEqual(['reward-a']);
  });

  it('records a completed session result through recordResult', () => {
    const result = {
      gameId: 'game-count',
      gameName: 'Counting',
      levelId: 'count-level-1',
      levelOrder: 1,
      attempts: [{ questionId: 'q1', correct: true, overtime: false }],
      score: 100,
      accuracy: 1,
      rewarded: [{ id: 'reward-a', kind: 'badge', name: 'Buddy' }],
    } as unknown as SessionResult;
    useProgressionStore.getState().recordResult(result, pack, 42);
    const state = useProgressionStore.getState().progress;
    expect(state.updatedAt).toBe(42);
    expect(state.skills['skill-numeracy']).toEqual({ plays: 1, correct: 1, total: 1 });
  });
});
