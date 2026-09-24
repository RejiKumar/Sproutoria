import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { createRepositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { buildContentDocument } from '@/content/publish';
import { createContentRefresher } from '@/content/refresh';
import type { ContentGateway } from '@/content/gateway';
import { resetContentStore, useContentStore } from '@/content/store';
import { isOffline, reportConnectivitySuccess } from '@/parents/connectivity';

import { makePack } from './fixtures';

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
    const doc = documentFor('0.5.0');
    const { repos, gateway, onInstalled, refresher } = await setup(doc);
    const ok = await refresher.refreshContent('en');

    expect(ok).toBe(true);
    expect(useContentStore.getState().source).toBe('remote');
    expect(useContentStore.getState().installedVersion).toBe('0.5.0');
    expect(onInstalled).toHaveBeenCalledTimes(1);
    expect(onInstalled).toHaveBeenCalledWith(
      expect.objectContaining({ meta: expect.objectContaining({ version: '0.5.0' }) }),
    );
    expect((await repos.contentPacks.get('en'))?.version).toBe('0.5.0');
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
    const { onInstalled, refresher } = await setup(documentFor('0.3.0'));
    expect(await refresher.refreshContent('en')).toBe(false);
    expect(onInstalled).not.toHaveBeenCalled();
    expect(useContentStore.getState().source).toBe('bundled');
  });

  it('never downgrades below a previously installed pack', async () => {
    const { refresher: firstRefresher } = await setup(documentFor('0.6.0'));
    await firstRefresher.refreshContent('en');
    expect(useContentStore.getState().installedVersion).toBe('0.6.0');

    const { refresher, onInstalled } = await setup(documentFor('0.5.0'));
    await refresher.refreshContent('en');
    expect(onInstalled).not.toHaveBeenCalled();
    expect(useContentStore.getState().installedVersion).toBe('0.6.0');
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
