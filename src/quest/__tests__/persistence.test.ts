import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { QuestRecord } from '@/quest/types';
import { loadQuestRecordsForParent, persistQuestRecord } from '@/quest/persistence';
import type { Repositories } from '@/db';
import { createRepositories, runMigrations } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { getRepositories } from '@/sync/runtime';

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;

const PENDING: QuestRecord = {
  questId: 'quest-read-a-book',
  childId: 'slot0',
  scope: 'child',
  state: 'awaiting-confirmation',
  requestedAt: 1700000000000,
  confirmedAt: null,
};

describe('quest record persistence', () => {
  let repos: Repositories;

  beforeEach(async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
  });

  it('round-trips a record through SQLite, grouped by child', async () => {
    await persistQuestRecord('uid-1', PENDING);

    const loaded = await loadQuestRecordsForParent('uid-1');
    expect(loaded.slot0?.[PENDING.questId]).toEqual(PENDING);
  });

  it('overwrites in place on the same child + quest instead of duplicating', async () => {
    await persistQuestRecord('uid-1', PENDING);
    await persistQuestRecord('uid-1', {
      ...PENDING,
      state: 'completed',
      confirmedAt: 1700000000100,
    });

    const loaded = await loadQuestRecordsForParent('uid-1');
    expect(Object.keys(loaded.slot0 ?? {})).toEqual([PENDING.questId]);
    expect(loaded.slot0?.[PENDING.questId]?.state).toBe('completed');
  });

  it('scopes records per parent', async () => {
    await persistQuestRecord('uid-1', PENDING);
    await persistQuestRecord('uid-2', { ...PENDING, childId: 'slot1' });

    expect(Object.keys((await loadQuestRecordsForParent('uid-1')).slot0 ?? {})).toEqual([
      PENDING.questId,
    ]);
    expect(Object.keys((await loadQuestRecordsForParent('uid-2')).slot1 ?? {})).toEqual([
      PENDING.questId,
    ]);
  });

  it('discards malformed rows on load instead of trusting them', async () => {
    await repos.quests.upsert({
      parentUid: 'uid-1',
      childId: 'slot0',
      questId: 'quest-broken',
      scope: 'club',
      state: 'pending',
      requestedAt: null,
      confirmedAt: null,
    });
    await persistQuestRecord('uid-1', PENDING);

    const loaded = await loadQuestRecordsForParent('uid-1');
    expect(Object.keys(loaded.slot0 ?? {})).toEqual([PENDING.questId]);
  });
});
