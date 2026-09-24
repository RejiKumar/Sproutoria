import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ContentPack } from '@/data/model/content';
import type { SessionResult } from '@/game/types';
import { emptyProgression } from '@/progression';
import { applySessionOutcome } from '@/progression/rules';
import type { SessionOutcome } from '@/progression/types';
import {
  hasCollectedReward,
  selectChildProgress,
  STORAGE_KEY,
  useProgressionStore,
} from '@/state/progressionStore';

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

describe('useProgressionStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await useProgressionStore.persist.rehydrate();
    useProgressionStore.setState({ isHydrated: false, progressByChild: {} });
  });

  it('starts empty and reports not hydrated until storage rehydration', () => {
    useProgressionStore.setState({ progressByChild: {}, isHydrated: false });
    expect(selectChildProgress(useProgressionStore.getState(), 'slot0').totalXp).toBe(0);
    expect(useProgressionStore.getState().isHydrated).toBe(false);
    useProgressionStore.getState().setHydrated(true);
    expect(useProgressionStore.getState().isHydrated).toBe(true);
  });

  it('records an outcome under the given child only', () => {
    useProgressionStore.getState().recordOutcome(outcome, pack, 'slot0');
    const state = useProgressionStore.getState();
    const child = selectChildProgress(state, 'slot0');
    expect(child.totalStars).toBe(3);
    expect(child.games['game-count'].plays).toBe(1);
    expect(child.collectedRewardIds).toEqual(['reward-a']);
    expect(hasCollectedReward(state, 'slot0', 'reward-a')).toBe(true);
    expect(selectChildProgress(state, 'slot1').totalStars).toBe(0);
    expect(hasCollectedReward(state, 'slot1', 'reward-a')).toBe(false);
  });

  it('keeps sibling children isolated across repeated sessions', () => {
    const lower: SessionOutcome = { ...outcome, score: 100, accuracy: 0.5, correct: 2 };
    useProgressionStore.getState().recordOutcome(outcome, pack, 'slot0');
    useProgressionStore.getState().recordOutcome(lower, pack, 'slot0');
    useProgressionStore.getState().recordOutcome(lower, pack, 'slot1');
    const state = useProgressionStore.getState();
    expect(selectChildProgress(state, 'slot0').totalStars).toBe(5);
    expect(selectChildProgress(state, 'slot0').games['game-count'].plays).toBe(2);
    expect(selectChildProgress(state, 'slot1').games['game-count'].plays).toBe(1);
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
    useProgressionStore.getState().recordResult(result, pack, 'slot0', 42);
    const child = selectChildProgress(useProgressionStore.getState(), 'slot0');
    expect(child.updatedAt).toBe(42);
    expect(child.skills['skill-numeracy']).toEqual({ plays: 1, correct: 1, total: 1 });
  });

  it('never writes when no active child is provided', () => {
    useProgressionStore.getState().recordOutcome(outcome, pack, null);
    useProgressionStore.getState().recordResult({} as SessionResult, pack, null, 42);
    expect(useProgressionStore.getState().progressByChild).toEqual({});
  });

  it('returns an empty progression for missing children and null selectors', () => {
    const state = useProgressionStore.getState();
    expect(selectChildProgress(state, 'nope')).toEqual(emptyProgression());
    expect(selectChildProgress(state, null)).toEqual(emptyProgression());
    expect(hasCollectedReward(state, null, 'reward-a')).toBe(false);
  });

  it('persists per-child progress under the shared storage key', async () => {
    useProgressionStore.getState().recordOutcome(outcome, pack, 'slot0');
    useProgressionStore
      .getState()
      .recordOutcome({ ...outcome, score: 90, correct: 1, rewardedIds: [] }, pack, 'slot1');
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw ?? '{}') as {
      state?: { progressByChild?: Record<string, unknown> };
    };
    expect(Object.keys(parsed.state?.progressByChild ?? {})).toEqual(['slot0', 'slot1']);
  });

  it('rehydrates a fresh store from persisted per-child progress', async () => {
    const persistedChild = applySessionOutcome(emptyProgression(), outcome, pack);
    useProgressionStore.setState({ isHydrated: false, progressByChild: {} });
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { progressByChild: { slot0: persistedChild } }, version: 0 }),
    );
    await useProgressionStore.persist.rehydrate();
    const child = selectChildProgress(useProgressionStore.getState(), 'slot0');
    expect(child.collectedRewardIds).toEqual(['reward-a']);
    expect(child.totalStars).toBe(3);
    expect(useProgressionStore.getState().isHydrated).toBe(true);
  });

  it('discards legacy non-attributable progress and never assigns it to a child', async () => {
    const legacy = {
      progress: { ...emptyProgression(), totalXp: 999, collectedRewardIds: ['old'] },
    };
    useProgressionStore.setState({ isHydrated: false, progressByChild: {} });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ state: legacy, version: 0 }));
    await useProgressionStore.persist.rehydrate();
    expect(useProgressionStore.getState().progressByChild).toEqual({});
    expect(selectChildProgress(useProgressionStore.getState(), 'slot0')).toEqual(
      emptyProgression(),
    );
  });

  it('hydrates missing or malformed session logs safely', async () => {
    const childWithoutSessions = {
      version: 1,
      totalXp: 10,
      totalStars: 1,
      games: {},
      collectedRewardIds: [],
      achievedKeys: [],
      skills: {},
      updatedAt: 3,
    };
    useProgressionStore.setState({ isHydrated: false, progressByChild: {} });
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: {
          progressByChild: {
            slot0: childWithoutSessions,
            slot1: { ...childWithoutSessions, sessions: { nope: true } },
          },
        },
        version: 0,
      }),
    );
    await useProgressionStore.persist.rehydrate();
    const state = useProgressionStore.getState();
    expect(selectChildProgress(state, 'slot0').sessions).toEqual([]);
    expect(selectChildProgress(state, 'slot1').sessions).toEqual([]);
    expect(selectChildProgress(state, 'slot0').totalXp).toBe(10);
  });
});
