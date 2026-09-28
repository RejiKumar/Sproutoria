import { describe, expect, it } from '@jest/globals';

import { createRepositories } from '@/db';
import { runMigrations, SCHEMA_VERSION } from '@/db/migrations';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import type { ChildProfile } from '@/parents/types/profile';

describe('runMigrations', () => {
  it('moves a fresh database to the current schema version', async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(Number(row?.user_version)).toBe(SCHEMA_VERSION);
  });

  it('is idempotent across repeated runs', async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    await runMigrations(db);
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(Number(row?.user_version)).toBe(SCHEMA_VERSION);
  });

  it('leaves repository traffic working after migrations', async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    const repos = createRepositories(db);
    const profile: ChildProfile = {
      childId: 'slot0',
      nickname: 'Mia',
      avatarId: 'sprout-flower',
      ageBand: 'early',
      createdAt: 1,
      updatedAt: 1,
    };
    await repos.children.upsert(profile, 'uid-1');
    const listed = await repos.children.listByParent('uid-1');
    expect(listed).toHaveLength(1);
    expect(listed[0]?.nickname).toBe('Mia');
  });

  it('creates the v2 content_packs table', async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    const repos = createRepositories(db);
    await repos.contentPacks.put({
      channel: 'en',
      version: '0.4.0',
      checksum: 'sha-fnv1a:abc12300',
      payloadJson: '{}',
      publishedAt: 1,
      installedAt: 2,
    });
    expect((await repos.contentPacks.get('en'))?.version).toBe('0.4.0');
  });

  it('creates the v3 adventure_runs table', async () => {
    const db = await makeInMemoryDb();
    await runMigrations(db);
    const repos = createRepositories(db);
    await repos.adventureRuns.upsert(
      'uid-1',
      'slot0',
      'adventure-a',
      '{"adventureId":"adventure-a"}',
      1,
    );
    const row = await repos.adventureRuns.get('uid-1', 'slot0', 'adventure-a');
    expect(row?.updatedAt).toBe(1);
    expect(JSON.parse(row?.stateJson ?? '')).toEqual({ adventureId: 'adventure-a' });
  });
});
