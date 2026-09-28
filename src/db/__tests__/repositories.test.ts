import { describe, expect, it } from '@jest/globals';

import { createRepositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { emptyProgression, type ProgressionState } from '@/progression/types';
import type { ChildProfile } from '@/parents/types/profile';
import type { SyncOp } from '@/sync/ops';

const profile = (childId: string, nickname: string, createdAt: number): ChildProfile => ({
  childId,
  nickname,
  avatarId: 'sprout-flower',
  ageBand: 'early',
  createdAt,
  updatedAt: createdAt,
});

describe('childrenRepository', () => {
  it('lists children for a parent in creation order', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.children.upsert(profile('slot1', 'Mia', 2), 'uid-1');
    await repos.children.upsert(profile('slot0', 'Leo', 1), 'uid-1');

    const children = await repos.children.listByParent('uid-1');
    expect(children.map((child) => child.childId)).toEqual(['slot0', 'slot1']);
    expect(children[0]?.nickname).toBe('Leo');
  });

  it('keeps the same slot id isolated per parent', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.children.upsert(profile('slot0', 'Mia', 1), 'uid-1');
    await repos.children.upsert(profile('slot0', 'Other', 5), 'uid-2');

    expect(await repos.children.listByParent('uid-1')).toHaveLength(1);
    expect(await repos.children.listByParent('uid-2')).toHaveLength(1);
    expect((await repos.children.get('slot0', 'uid-1'))?.nickname).toBe('Mia');
    expect((await repos.children.get('slot0', 'uid-2'))?.nickname).toBe('Other');
  });

  it('upserts idempotently: re-writing a child updates fields in place', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.children.upsert(profile('slot0', 'Mia', 1), 'uid-1');
    await repos.children.upsert(
      { ...profile('slot0', 'Mia', 1), nickname: 'Mia 2.0', updatedAt: 2 },
      'uid-1',
    );
    const children = await repos.children.listByParent('uid-1');
    expect(children).toHaveLength(1);
    expect(children[0]?.nickname).toBe('Mia 2.0');
    expect(children[0]?.updatedAt).toBe(2);
  });

  it('counts and removes by parent scope', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.children.upsert(profile('slot0', 'Mia', 1), 'uid-1');
    await repos.children.upsert(profile('slot0', 'Mia', 1), 'uid-2');
    expect(await repos.children.countByParent('uid-1')).toBe(1);
    await repos.children.remove('slot0', 'uid-1');
    expect(await repos.children.get('slot0', 'uid-1')).toBeNull();
    expect(await repos.children.countByParent('uid-2')).toBe(1);
  });
});

describe('progressionRepository', () => {
  const state: ProgressionState = {
    ...emptyProgression(),
    totalXp: 10,
    updatedAt: 5,
  };

  it('returns null when no state exists', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    expect(await repos.progression.get('uid-1', 'slot0')).toBeNull();
  });

  it('monotonically increases revision across writes', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    const first = await repos.progression.upsert('uid-1', 'slot0', state, 5);
    const second = await repos.progression.upsert('uid-1', 'slot0', { ...state, totalXp: 20 }, 6);
    expect(first.revision).toBe(1);
    expect(second.revision).toBe(2);

    const stored = await repos.progression.get('uid-1', 'slot0');
    expect(stored?.revision).toBe(2);
    expect(stored?.state.totalXp).toBe(20);
    expect(stored?.updatedAt).toBe(6);
  });

  it('scopes progression per parent', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.progression.upsert('uid-1', 'slot0', state, 1);
    await repos.progression.upsert('uid-2', 'slot0', { ...state, totalXp: 99 }, 2);
    expect((await repos.progression.get('uid-1', 'slot0'))?.state.totalXp).toBe(10);
    expect((await repos.progression.get('uid-2', 'slot0'))?.state.totalXp).toBe(99);
    const all = await repos.progression.getAll('uid-2');
    expect(all).toHaveLength(1);
    expect(all[0]?.childId).toBe('slot0');
  });
});

describe('sessionsRepository', () => {
  it('stores sessions per parent+child ordered by most recent first', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.sessions.upsert({
      parentUid: 'uid-1',
      childId: 'slot0',
      sessionId: 's1',
      gameId: 'g',
      gameName: 'Game',
      stars: 2,
      xp: 10,
      completedAt: 1,
    });
    await repos.sessions.upsert({
      parentUid: 'uid-1',
      childId: 'slot0',
      sessionId: 's2',
      gameId: 'g',
      gameName: 'Game',
      stars: 3,
      xp: 20,
      completedAt: 2,
    });
    await repos.sessions.upsert({
      parentUid: 'uid-1',
      childId: 'slot1',
      sessionId: 's3',
      gameId: 'g',
      gameName: 'Game',
      stars: 3,
      xp: 20,
      completedAt: 3,
    });

    const sessions = await repos.sessions.listByChild('uid-1', 'slot0');
    expect(sessions.map((session) => session.sessionId)).toEqual(['s2', 's1']);
    expect(await repos.sessions.countByChild('uid-1', 'slot0')).toBe(2);
  });

  it('re-writing a session id is idempotent', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.sessions.upsert({
      parentUid: 'uid-1',
      childId: 'slot0',
      sessionId: 's1',
      gameId: 'g',
      gameName: 'Old',
      stars: 1,
      xp: 5,
      completedAt: 1,
    });
    await repos.sessions.upsert({
      parentUid: 'uid-1',
      childId: 'slot0',
      sessionId: 's1',
      gameId: 'g',
      gameName: 'New',
      stars: 3,
      xp: 15,
      completedAt: 1,
    });
    const sessions = await repos.sessions.listByChild('uid-1', 'slot0');
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.gameName).toBe('New');
  });
});

describe('contentRepository', () => {
  it('stores and reads content metadata', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    expect(await repos.content.get('pack')).toBeNull();
    await repos.content.upsert({
      contentKey: 'pack',
      version: '1.2.0',
      checksum: 'abc',
      updatedAt: 1,
    });
    await repos.content.upsert({
      contentKey: 'pack',
      version: '1.3.0',
      checksum: 'def',
      updatedAt: 2,
    });
    const record = await repos.content.get('pack');
    expect(record?.version).toBe('1.3.0');
    expect(record?.checksum).toBe('def');
  });
});

describe('contentPackRepository', () => {
  it('starts with no installed pack and upserts one per channel', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    expect(await repos.contentPacks.get('en')).toBeNull();
    await repos.contentPacks.put({
      channel: 'en',
      version: '0.4.0',
      checksum: 'sha-fnv1a:abc12300',
      payloadJson: '{"meta":{"version":"0.4.0"}}',
      publishedAt: 10,
      installedAt: 20,
    });
    const record = await repos.contentPacks.get('en');
    expect(record?.version).toBe('0.4.0');
    expect(record?.payloadJson).toBe('{"meta":{"version":"0.4.0"}}');
    expect(record?.installedAt).toBe(20);
  });

  it('replaces an existing row on re-install and keeps channels isolated', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.contentPacks.put({
      channel: 'en',
      version: '0.4.0',
      checksum: 'sha-fnv1a:abc12300',
      payloadJson: '{"version":"0.4.0"}',
      publishedAt: 10,
      installedAt: 20,
    });
    await repos.contentPacks.put({
      channel: 'en',
      version: '0.5.0',
      checksum: 'sha-fnv1a:def45600',
      payloadJson: '{"version":"0.5.0"}',
      publishedAt: 30,
      installedAt: 40,
    });
    expect((await repos.contentPacks.get('en'))?.version).toBe('0.5.0');
    expect(await repos.contentPacks.get('es')).toBeNull();
  });
});

describe('syncRepository', () => {
  const op = (
    overrides: Partial<Omit<SyncOp, 'payload'>> & { payload?: SyncOp['payload'] } = {},
  ): SyncOp => ({
    opId: 'op-1',
    parentUid: 'uid-1',
    kind: 'progression.sync',
    entityId: 'slot0',
    payload: { kind: 'progression.sync', payload: { revision: 1, state: emptyProgression() } },
    createdAt: 1,
    ...overrides,
  });

  it('coalesces pending ops for the same kind + entity into one row', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    const first = await repos.sync.enqueueOp(op());
    const second = await repos.sync.enqueueOp(op({ createdAt: 2 }));
    expect(second).toBe(first);
    expect(await repos.sync.countPending()).toBe(1);
  });

  it('keeps separate pending ops per entity', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.sync.enqueueOp(op({ entityId: 'slot0' }));
    await repos.sync.enqueueOp(op({ entityId: 'slot1' }));
    expect(await repos.sync.countPending()).toBe(2);
  });

  it('lists pending ops oldest first and marks them done', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.sync.enqueueOp(op({ opId: 'op-1', createdAt: 10 }));
    await repos.sync.enqueueOp(op({ opId: 'op-2', entityId: 'slot1', createdAt: 5 }));
    const pending = await repos.sync.listPending();
    expect(pending[0]?.opId).toBe('op-2');
    expect(pending[1]?.opId).toBe('op-1');
    await repos.sync.markDone('op-1', 99);
    const remaining = await repos.sync.listPending();
    expect(remaining.map((row) => row.opId)).toEqual(['op-2']);
  });

  it('bumps attempts and drops ops', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.sync.enqueueOp(op());
    await repos.sync.bumpAttempts('op-1', 3, 7);
    const pending = await repos.sync.listPending();
    expect(pending[0]?.attempts).toBe(3);
    await repos.sync.dropOp('op-1');
    expect(await repos.sync.countPending()).toBe(0);
  });

  it('round-trips sync metadata', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    expect(await repos.sync.getSyncMeta('lastConflict')).toBeNull();
    await repos.sync.setSyncMeta('lastConflict', { at: 1 });
    expect(await repos.sync.getSyncMeta('lastConflict')).toEqual({ at: 1 });
  });
});

describe('adventureRunsRepository', () => {
  it('upserts, lists by parent, and scopes runs per child and adventure', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.adventureRuns.upsert('uid-1', 'slot0', 'adventure-a', '{"phase":"stage-start"}', 1);
    await repos.adventureRuns.upsert('uid-1', 'slot1', 'adventure-a', '{"phase":"stage-start"}', 1);
    await repos.adventureRuns.upsert('uid-1', 'slot0', 'adventure-b', '{"phase":"stage-start"}', 1);

    const rows = await repos.adventureRuns.listByParent('uid-1');
    expect(rows).toHaveLength(3);
    const a = await repos.adventureRuns.get('uid-1', 'slot0', 'adventure-a');
    expect(a?.stateJson).toBe('{"phase":"stage-start"}');
    expect(await repos.adventureRuns.get('uid-1', 'slot0', 'adventure-nope')).toBeNull();
  });

  it('re-writing the same (parent, child, adventure) updates in place', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.adventureRuns.upsert('uid-1', 'slot0', 'adventure-a', '{"phase":"stage-start"}', 1);
    await repos.adventureRuns.upsert(
      'uid-1',
      'slot0',
      'adventure-a',
      '{"phase":"awaiting-answers"}',
      2,
    );
    const rows = await repos.adventureRuns.listByParent('uid-1');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.stateJson).toBe('{"phase":"awaiting-answers"}');
    expect(rows[0]?.updatedAt).toBe(2);
  });

  it('removes a run within its parent scope', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    await repos.adventureRuns.upsert('uid-1', 'slot0', 'adventure-a', '{}', 1);
    await repos.adventureRuns.upsert('uid-2', 'slot0', 'adventure-a', '{}', 1);
    await repos.adventureRuns.remove('uid-1', 'slot0', 'adventure-a');
    expect(await repos.adventureRuns.get('uid-1', 'slot0', 'adventure-a')).toBeNull();
    expect(await repos.adventureRuns.get('uid-2', 'slot0', 'adventure-a')).not.toBeNull();
  });
});
