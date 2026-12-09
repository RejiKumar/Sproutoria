import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { Creation } from '@/creation/types';
import { loadCreationsForParent, persistCreation } from '@/creation/persistence';
import type { Repositories } from '@/db';
import { createRepositories, runMigrations } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { getRepositories } from '@/sync/runtime';

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;

const CREATION: Creation = {
  id: 'slot0:story:level-3:1700000000000',
  childId: 'slot0',
  kind: 'story',
  packName: 'counting island',
  levelId: 'level-3',
  gameId: 'game-count',
  title: 'The Lost Tunnel',
  input: 'Once, a sprout found a tunnel that led to the counting island.',
  createdAt: 1700000000000,
};

describe('creation persistence', () => {
  let repos: Repositories;

  beforeEach(async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
  });

  it('round-trips a creation through SQLite, grouped by child', async () => {
    await persistCreation('uid-1', CREATION);

    const loaded = await loadCreationsForParent('uid-1');
    expect(Object.keys(loaded)).toEqual(['slot0']);
    expect(loaded.slot0).toEqual([CREATION]);
  });

  it('overwrites in place on the same creation id instead of duplicating', async () => {
    await persistCreation('uid-1', CREATION);
    await persistCreation('uid-1', { ...CREATION, title: 'The Lost Tunnel, again', createdAt: 2 });

    const rows = await repos.creations.listByParent('uid-1');
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe('The Lost Tunnel, again');
  });

  it('keeps creations scoped per parent', async () => {
    await persistCreation('uid-1', CREATION);
    await persistCreation('uid-2', { ...CREATION, childId: 'slot1', createdAt: 5 });

    expect(Object.keys(await loadCreationsForParent('uid-1'))).toEqual(['slot0']);
    expect(Object.keys(await loadCreationsForParent('uid-2'))).toEqual(['slot1']);
  });

  it('discards malformed rows on load instead of trusting them', async () => {
    await repos.creations.upsert({
      parentUid: 'uid-1',
      childId: 'slot0',
      creationId: 'bad-kind',
      kind: 'drawing',
      packName: 'x',
      levelId: 'level-1',
      gameId: 'game-count',
      title: 'Not a sprite',
      input: 'nope',
      createdAt: 1,
    });
    await persistCreation('uid-1', CREATION);

    const loaded = await loadCreationsForParent('uid-1');
    expect(loaded.slot0.map((creation) => creation.id)).toEqual([CREATION.id]);
  });
});
