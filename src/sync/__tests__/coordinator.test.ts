import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createRepositories, runMigrations, type Repositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import type { ChildProfile } from '@/parents/types/profile';
import { emptyProgression } from '@/progression/types';
import type { CloudWriteGateway } from '@/sync/cloudGateway';
import { createSyncCoordinator } from '@/sync/coordinator';
import { enqueueChildCreate, enqueueProgressionSync } from '@/sync/outboxWriters';

const PROFILE: ChildProfile = {
  childId: 'slot0',
  nickname: 'Mia',
  avatarId: 'sprout-flower',
  ageBand: 'early',
  createdAt: 1,
  updatedAt: 1,
};

function makeGateway(overrides: Partial<CloudWriteGateway> = {}): CloudWriteGateway {
  return {
    upsertChild: jest.fn(async () => undefined),
    deleteChild: jest.fn(async () => undefined),
    syncProgression: jest.fn(async () => undefined),
    appendSession: jest.fn(async () => undefined),
    pullChildren: jest.fn(async () => []),
    ...overrides,
  } as CloudWriteGateway;
}

async function makeRepos(): Promise<Repositories> {
  const db = await makeInMemoryDb();
  await runMigrations(db);
  return createRepositories(db);
}

const conflictError = { code: 'firestore/permission-denied', message: 'Forbidden slot' };
const offlineError = { code: 'firestore/unavailable', message: 'Offline' };

describe('SyncCoordinator', () => {
  let repos: Repositories;

  beforeEach(async () => {
    repos = await makeRepos();
  });

  it('drains a child.upsert op into the cloud and marks it done', async () => {
    const gateway = makeGateway();
    const coordinator = createSyncCoordinator(repos, gateway);
    await enqueueChildCreate(repos, 'uid-1', PROFILE);

    const result = await coordinator.syncNow();

    expect(result).toEqual({ synced: 1, retried: 0, dropped: 0 });
    expect((gateway.upsertChild as jest.Mock).mock.calls[0][0]).toBe('uid-1');
    expect((gateway.upsertChild as jest.Mock).mock.calls[0][1]).toMatchObject({ childId: 'slot0' });
    expect(await repos.sync.countPending()).toBe(0);
  });

  it('writes progression.sync after the local write succeeded', async () => {
    const gateway = makeGateway();
    const coordinator = createSyncCoordinator(repos, gateway);
    const state = emptyProgression();
    const { revision } = await repos.progression.upsert('uid-1', 'slot0', state, 10);
    await enqueueProgressionSync(repos, 'uid-1', 'slot0', { revision, state });

    await coordinator.syncNow();

    const call = (gateway.syncProgression as jest.Mock).mock.calls[0];
    expect(call[0]).toBe('uid-1');
    expect(call[1]).toBe('slot0');
    expect(call[2]).toMatchObject({ revision });
  });

  it('drops child.upsert immediately on a conflict refusal and records lastConflict', async () => {
    const gateway = makeGateway({
      upsertChild: jest.fn(async () => {
        throw conflictError;
      }),
    });
    const coordinator = createSyncCoordinator(repos, gateway);
    await enqueueChildCreate(repos, 'uid-1', PROFILE);

    const result = await coordinator.syncNow();

    expect(result.dropped).toBe(1);
    expect(await repos.sync.countPending()).toBe(0);
    const meta = await repos.sync.getSyncMeta('lastConflict');
    expect(meta).toMatchObject({ kind: 'child.upsert', entityId: 'slot0' });
  });

  it('retries offline failures and drops only after the attempt ceiling', async () => {
    const gateway = makeGateway({
      upsertChild: jest.fn(async () => {
        throw offlineError;
      }),
    });
    const coordinator = createSyncCoordinator(repos, gateway, { backoffDelay: () => 0 });
    await enqueueChildCreate(repos, 'uid-1', PROFILE);

    let dropped = 0;
    for (let run = 0; run < 8 && dropped === 0; run += 1) {
      const result = await coordinator.syncNow();
      dropped = result.dropped;
    }

    expect(dropped).toBe(1);
    expect(await repos.sync.countPending()).toBe(0);
    expect((gateway.upsertChild as jest.Mock).mock.calls).toHaveLength(5);
  });

  it('spaces retried drains per the backoff schedule', async () => {
    const gateway = makeGateway({
      upsertChild: jest.fn(async () => {
        throw offlineError;
      }),
    });
    let clock = 1000;
    const coordinator = createSyncCoordinator(repos, gateway, {
      backoffDelay: () => 500,
      now: () => clock,
    });
    await enqueueChildCreate(repos, 'uid-1', PROFILE);
    const attempts = () => (gateway.upsertChild as jest.Mock).mock.calls.length;

    const first = await coordinator.syncNow();
    expect(first.retried).toBe(1);
    expect(attempts()).toBe(1);

    const second = await coordinator.syncNow();
    expect(second.retried).toBe(1);
    expect(attempts()).toBe(1);

    clock += 500;
    const third = await coordinator.syncNow();
    expect(third.retried).toBe(1);
    expect(attempts()).toBe(2);
    expect(await repos.sync.countPending()).toBe(1);
  });

  it('pullNow upserts children from the cloud and reports connectivity success', async () => {
    const gateway = makeGateway({
      pullChildren: jest.fn(async () => [{ ...PROFILE, nickname: 'Remote Mia' }]),
    });
    const coordinator = createSyncCoordinator(repos, gateway);

    await coordinator.pullNow('uid-1');

    const stored = await repos.children.get('slot0', 'uid-1');
    expect(stored?.nickname).toBe('Remote Mia');
  });
});
