import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act } from '@testing-library/react-native';

import type { Repositories } from '@/db';
import { createRepositories, runMigrations } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { persistQuestRecord } from '@/quest/persistence';
import { hydrateQuestStore, useQuestStore } from '@/quest/store';
import { getRepositories } from '@/sync/runtime';
import { useProgressionStore } from '@/state/progressionStore';
import { emptyProgression } from '@/progression';

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;

jest.mock('@/quest/persistence', () => ({
  persistQuestRecord: jest.fn(),
}));

const mockPersistQuestRecord = persistQuestRecord as jest.Mock<() => Promise<void>>;

const REWARDS = ['reward-word-badge'];

function childBooks(childId: string) {
  return useQuestStore.getState().byChild[childId] ?? {};
}

describe('quest store — parent confirmation is the sole reward path', () => {
  let repos: Repositories;

  beforeEach(async () => {
    jest.clearAllMocks();
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
    useQuestStore.setState({ byChild: {}, isHydrated: false });
    useProgressionStore.setState({
      isHydrated: false,
      progressByChild: { slot0: emptyProgression() },
    });
  });

  it('a child marking a quest done records awaiting confirmation and grants no reward', () => {
    act(() => {
      useQuestStore.getState().requestQuestDone('quest-read-a-book', 'child', 'slot0');
    });

    const record = childBooks('slot0')['quest-read-a-book'];
    expect(record.state).toBe('awaiting-confirmation');
    expect(record.confirmedAt).toBeNull();
    expect(useProgressionStore.getState().progressByChild.slot0.collectedRewardIds).toEqual([]);
    expect(mockPersistQuestRecord).toHaveBeenCalledWith('', record);
  });

  it('confirmation is the only path: a non-pending record confirms nothing', () => {
    act(() => {
      useQuestStore.getState().requestQuestDone('quest-read-a-book', 'child', 'slot0');
      useQuestStore.getState().confirmRequest('quest-read-a-book', 'slot0', REWARDS);
      // A second confirm is a no-op.
      useQuestStore.getState().confirmRequest('quest-read-a-book', 'slot0', REWARDS);
    });

    expect(childBooks('slot0')['quest-read-a-book'].state).toBe('completed');
    // Granted exactly once.
    expect(useProgressionStore.getState().progressByChild.slot0.collectedRewardIds).toEqual(
      REWARDS,
    );
    expect(useProgressionStore.getState().progressByChild.slot0.completedQuestIds).toEqual([
      'quest-read-a-book',
    ]);
  });

  it('a parent proposing a family quest lands proposed until the child finishes it', () => {
    act(() => {
      useQuestStore.getState().proposeFamily('quest-garden-together', 'slot0');
    });
    expect(childBooks('slot0')['quest-garden-together'].state).toBe('proposed');

    act(() => {
      useQuestStore.getState().requestQuestDone('quest-garden-together', 'family', 'slot0');
    });
    expect(childBooks('slot0')['quest-garden-together'].state).toBe('awaiting-confirmation');

    act(() => {
      useQuestStore
        .getState()
        .confirmRequest('quest-garden-together', 'slot0', ['reward-garden-coin']);
    });
    expect(childBooks('slot0')['quest-garden-together'].state).toBe('completed');
    expect(useProgressionStore.getState().progressByChild.slot0.collectedRewardIds).toEqual([
      'reward-garden-coin',
    ]);
  });

  it('keeps records scoped per child', () => {
    act(() => {
      useQuestStore.getState().requestQuestDone('quest-read-a-book', 'child', 'slot0');
    });
    hydrateQuestStore({});
    expect(childBooks('slot0')['quest-read-a-book']).toBeUndefined();
  });

  it('hydrates from local persistence, flipping isHydrated', () => {
    hydrateQuestStore({
      slot0: {
        'quest-read-a-book': {
          questId: 'quest-read-a-book',
          childId: 'slot0',
          scope: 'child',
          state: 'awaiting-confirmation',
          requestedAt: 1,
          confirmedAt: null,
        },
      },
    });
    expect(useQuestStore.getState().isHydrated).toBe(true);
    expect(childBooks('slot0')['quest-read-a-book']?.state).toBe('awaiting-confirmation');
  });
});
