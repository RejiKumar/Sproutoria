import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { getDoc } from '@react-native-firebase/firestore';

import bundled from '@/data/bundled/content-pack.json';
import { createRepositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { buildContentDocument } from '@/content/publish';
import { bootstrapContent, contentChannel, refreshAppContent } from '@/content/service';
import { resetContentStore, useContentStore } from '@/content/store';
import { reportConnectivitySuccess } from '@/parents/connectivity';

import { makePack } from './fixtures';

const BUNDLED_VERSION = (bundled as { meta: { version: string } }).meta.version;

/**
 * A version relative to the bundled pack, so these tests keep testing the *rule* (a cached or remote
 * pack must be strictly newer) rather than a literal that a content bump silently invalidates.
 */
function aboveBundled(bump: number): string {
  const [major, minor, patch] = BUNDLED_VERSION.split('.').map(Number);
  return `${major}.${minor}.${patch + bump}`;
}

function cachedRecord() {
  const doc = buildContentDocument(
    makePack({
      meta: { schemaVersion: 1, version: aboveBundled(1), packName: 'remote', locale: 'en' },
    }),
  );
  return {
    doc,
    record: {
      channel: 'en',
      version: doc.pack.meta.version,
      checksum: doc.checksum,
      payloadJson: JSON.stringify(doc.pack),
      publishedAt: doc.publishedAt,
      installedAt: 10,
    },
  };
}

const mockGetDoc = getDoc as jest.Mock<() => Promise<unknown>>;

describe('content service', () => {
  afterEach(() => {
    resetContentStore();
    reportConnectivitySuccess();
  });

  it('resolves the content channel from the bundled locale', () => {
    expect(contentChannel()).toBe('en');
  });

  it('hydrates a cached remote pack that is valid and newer', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    const { record } = cachedRecord();
    await repos.contentPacks.put(record);

    expect(await bootstrapContent(repos)).toBe(true);
    expect(useContentStore.getState().source).toBe('remote');
    expect(useContentStore.getState().installedVersion).toBe(aboveBundled(1));
  });

  it('stays bundled when there is no cache', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    expect(await bootstrapContent(repos)).toBe(false);
    expect(useContentStore.getState().source).toBe('bundled');
  });

  it('rejects a tampered cache entry', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    const { record } = cachedRecord();
    await repos.contentPacks.put({ ...record, checksum: 'sha-fnv1a:00000000' });

    expect(await bootstrapContent(repos)).toBe(false);
    expect(useContentStore.getState().source).toBe('bundled');
  });

  it('does not downgrade the served pack during hydration', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    const doc = buildContentDocument(
      makePack({ meta: { schemaVersion: 1, version: '0.2.0', packName: 'old', locale: 'en' } }),
    );
    await repos.contentPacks.put({
      channel: 'en',
      version: doc.pack.meta.version,
      checksum: doc.checksum,
      payloadJson: JSON.stringify(doc.pack),
      publishedAt: doc.publishedAt,
      installedAt: 10,
    });

    expect(await bootstrapContent(repos)).toBe(false);
    expect(useContentStore.getState().source).toBe('bundled');
  });

  it('refreshes from the Firestore aggregate document when signed in', async () => {
    const repos = createRepositories(await makeInMemoryDb());
    const newer = aboveBundled(2);
    const doc = buildContentDocument(
      makePack({ meta: { schemaVersion: 1, version: newer, packName: 'remote', locale: 'en' } }),
    );
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => doc });

    expect(await refreshAppContent(repos)).toBe(true);
    expect(useContentStore.getState().installedVersion).toBe(newer);
    expect((await repos.contentPacks.get('en'))?.version).toBe(newer);
  });
});
