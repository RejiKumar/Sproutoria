import { afterEach, describe, expect, it, jest } from '@jest/globals';

import bundled from '@/data/bundled/content-pack.json';
import { createRepositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { buildContentDocument } from '@/content/publish';
import { createContentRefresher } from '@/content/refresh';
import type { ContentGateway } from '@/content/gateway';
import { resetContentStore, useContentStore } from '@/content/store';
import { isOffline, reportConnectivitySuccess } from '@/parents/connectivity';

import { makePack } from './fixtures';

const BUNDLED_VERSION = bundledPack().meta.version;

function bundledPack(): { meta: { version: string } } {
  return bundled as { meta: { version: string } };
}

/**
 * A version relative to the bundled pack, so these tests keep testing the *rule* (a remote pack must
 * be strictly newer) instead of a hardcoded number that a content bump silently invalidates.
 */
function aboveBundled(bump: number): string {
  const [major, minor, patch] = BUNDLED_VERSION.split('.').map(Number);
  return `${major}.${minor}.${patch + bump}`;
}

function documentFor(version: string) {
  const pack = makePack({ meta: { schemaVersion: 1, version, packName: 'remote', locale: 'en' } });
  return buildContentDocument(pack);
}

describe('createContentRefresher', () => {
  afterEach(() => {
    resetContentStore();
    reportConnectivitySuccess();
  });

  async function setup(doc: ReturnType<typeof documentFor> | null, error?: unknown) {
    const repos = createRepositories(await makeInMemoryDb());
    const gateway: ContentGateway = {
      readContentDocument: jest.fn(async () => {
        if (error) {
          throw error;
        }
        return doc;
      }),
    };
    const onInstalled = jest.fn();
    const refresher = createContentRefresher({ repos, gateway, onInstalled });
    return { repos, gateway, onInstalled, refresher };
  }

  it('installs a newer valid remote pack and caches it', async () => {
    const newer = aboveBundled(1);
    const doc = documentFor(newer);
    const { repos, gateway, onInstalled, refresher } = await setup(doc);
    const ok = await refresher.refreshContent('en');

    expect(ok).toBe(true);
    expect(useContentStore.getState().source).toBe('remote');
    expect(useContentStore.getState().installedVersion).toBe(newer);
    expect(onInstalled).toHaveBeenCalledTimes(1);
    expect(onInstalled).toHaveBeenCalledWith(
      expect.objectContaining({ meta: expect.objectContaining({ version: newer }) }),
    );
    expect((await repos.contentPacks.get('en'))?.version).toBe(newer);
    expect((await repos.contentPacks.get('en'))?.checksum).toBe(doc.checksum);
    expect(gateway.readContentDocument).toHaveBeenCalledWith('en');
  });

  it('ignores an absent document and keeps bundled content', async () => {
    const { repos, onInstalled, refresher } = await setup(null);
    const ok = await refresher.refreshContent('en');

    expect(ok).toBe(false);
    expect(useContentStore.getState().source).toBe('bundled');
    expect(onInstalled).not.toHaveBeenCalled();
    expect(await repos.contentPacks.get('en')).toBeNull();
    expect(useContentStore.getState().lastCheckedAt).toEqual(expect.any(Number));
  });

  it('rejects an equal or older document', async () => {
    // The bundled version itself is "equal", not newer, so it must be refused.
    const { onInstalled, refresher } = await setup(documentFor(BUNDLED_VERSION));
    expect(await refresher.refreshContent('en')).toBe(false);
    expect(onInstalled).not.toHaveBeenCalled();
    expect(useContentStore.getState().source).toBe('bundled');
  });

  it('never downgrades below a previously installed pack', async () => {
    const newest = aboveBundled(2);
    const { refresher: firstRefresher } = await setup(documentFor(newest));
    await firstRefresher.refreshContent('en');
    expect(useContentStore.getState().installedVersion).toBe(newest);

    const { refresher, onInstalled } = await setup(documentFor(aboveBundled(1)));
    await refresher.refreshContent('en');
    expect(onInstalled).not.toHaveBeenCalled();
    expect(useContentStore.getState().installedVersion).toBe(newest);
  });

  it('stays silent on network failure and marks the check time', async () => {
    const { onInstalled, refresher } = await setup(
      null,
      new Error('FirebaseError: network request failed'),
    );
    const ok = await refresher.refreshContent('en');

    expect(ok).toBe(false);
    expect(useContentStore.getState().source).toBe('bundled');
    expect(onInstalled).not.toHaveBeenCalled();
    expect(useContentStore.getState().lastCheckedAt).toEqual(expect.any(Number));
    expect(isOffline()).toBe(true);
  });
});
