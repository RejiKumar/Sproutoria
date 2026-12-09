import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { AdventureDefinition, ContentPack } from '@/data/model/content';
import type { Repositories } from '@/db';
import { createRepositories, runMigrations } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { getRepositories } from '@/sync/runtime';
import { initialAdventureState, reduceAdventure } from '@/adventure/runner';
import { toPersistedAdventure } from '@/adventure/persistence';
import {
  loadAdventureRunsForParent,
  persistAdventureRun,
  removeAdventureRun,
} from '@/adventure/storePersistence';
import { emptyProgression } from '@/progression';

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;

const PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'persistence-test', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: [] }],
  levels: [{ id: 'level-1', gameId: 'game-count', order: 1, questionIds: ['q1'] }],
  questions: [
    {
      id: 'q1',
      gameId: 'game-count',
      order: 1,
      kind: 'pick-one',
      prompt: 'One',
      options: ['a', 'b'],
    },
  ],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
  locations: [],
};

const ADVENTURE: AdventureDefinition = {
  id: 'adventure-a',
  title: 'The Wobbly Bridge',
  framing: 'Cross it.',
  stages: [{ id: 'stage-1', gameId: 'game-count', levelId: 'level-1', title: 'Planks' }],
  rewardIds: [],
  locationId: 'loc',
};

/** A real persisted snapshot from the engine: `stage-start` after the child began the story. */
const snapshot = toPersistedAdventure(
  reduceAdventure(PACK, emptyProgression(), ADVENTURE, initialAdventureState(ADVENTURE), {
    type: 'start',
    sessionId: 's1',
    now: 1,
  }),
);

describe('adventure run persistence', () => {
  let repos: Repositories;

  beforeEach(async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
  });

  it('round-trips a snapshot through SQLite, grouped by child then adventure', async () => {
    await persistAdventureRun('uid-1', 'slot0', snapshot, 1);
    await persistAdventureRun('uid-1', 'slot1', snapshot, 2);

    const loaded = await loadAdventureRunsForParent('uid-1');
    expect(Object.keys(loaded)).toEqual(['slot0', 'slot1']);
    expect(loaded.slot0?.[ADVENTURE.id]).toEqual(snapshot);
    expect(loaded.slot1?.[ADVENTURE.id]).toEqual(snapshot);

    const row = await repos.adventureRuns.get('uid-1', 'slot0', ADVENTURE.id);
    expect(row?.updatedAt).toBe(1);
    expect(JSON.parse(row?.stateJson ?? '{}')).toEqual(snapshot);
  });

  it('overwrites a re-persisted run in place', async () => {
    await persistAdventureRun('uid-1', 'slot0', snapshot, 1);
    await persistAdventureRun('uid-1', 'slot0', snapshot, 2);
    const rows = await repos.adventureRuns.listByParent('uid-1');
    expect(rows).toHaveLength(1);
    expect((await repos.adventureRuns.get('uid-1', 'slot0', ADVENTURE.id))?.updatedAt).toBe(2);
  });

  it('keeps run snapshots scoped per parent', async () => {
    await persistAdventureRun('uid-1', 'slot0', snapshot, 1);
    await persistAdventureRun('uid-2', 'slot0', snapshot, 5);
    expect(Object.keys(await loadAdventureRunsForParent('uid-1'))).toEqual(['slot0']);
    expect(Object.keys(await loadAdventureRunsForParent('uid-2'))).toEqual(['slot0']);
  });

  it('drops rows that are not well-formed snapshots when loading', async () => {
    // Corrupt JSON and a structurally-invalid snapshot are both skipped rather than trusted.
    await repos.adventureRuns.upsert('uid-1', 'slot0', 'broken-json', 'not json', 1);
    await repos.adventureRuns.upsert('uid-1', 'slot0', 'not-a-snapshot', '{"adventureId":"x"}', 2);
    await persistAdventureRun('uid-1', 'slot0', snapshot, 3);

    const loaded = await loadAdventureRunsForParent('uid-1');
    expect(Object.keys(loaded.slot0 ?? {})).toEqual([ADVENTURE.id]);
  });

  it('removes a run snapshot', async () => {
    await persistAdventureRun('uid-1', 'slot0', snapshot, 1);
    await removeAdventureRun('uid-1', 'slot0', ADVENTURE.id);
    expect(await loadAdventureRunsForParent('uid-1')).toEqual({});
    expect(await repos.adventureRuns.get('uid-1', 'slot0', ADVENTURE.id)).toBeNull();
  });
});
