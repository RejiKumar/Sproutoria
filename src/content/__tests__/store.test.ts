import { afterEach, describe, expect, it } from '@jest/globals';

import { makePack } from '@/content/__tests__/fixtures';
import { resetContentStore, useContentStore } from '@/content/store';
import bundled from '@/data/bundled/content-pack.json';

const BUNDLED_VERSION = (bundled as { meta: { version: string } }).meta.version;

describe('content store', () => {
  afterEach(() => {
    resetContentStore();
  });

  it('starts bundled with the bundled version and no remote', () => {
    const state = useContentStore.getState();
    expect(state.source).toBe('bundled');
    expect(state.bundledVersion).toBe(BUNDLED_VERSION);
    expect(state.installedVersion).toBeNull();
    expect(state.lastCheckedAt).toBeNull();
    expect(state.pack.meta.version).toBe(BUNDLED_VERSION);
  });

  it('installs a remote pack and flips the effective source', () => {
    const remote = makePack({
      meta: { schemaVersion: 1, version: '0.5.0', packName: 'remote', locale: 'en' },
    });
    useContentStore.getState().installRemotePack(remote, 10);
    const state = useContentStore.getState();
    expect(state.source).toBe('remote');
    expect(state.installedVersion).toBe('0.5.0');
    expect(state.lastCheckedAt).toBe(10);
    expect(state.pack).toBe(remote);
  });

  it('tracks the last check without touching the served pack', () => {
    useContentStore.getState().setLastChecked(42);
    const state = useContentStore.getState();
    expect(state.lastCheckedAt).toBe(42);
    expect(state.source).toBe('bundled');
  });

  it('resets back to bundled', () => {
    useContentStore.getState().installRemotePack(
      makePack({
        meta: { schemaVersion: 1, version: '0.5.0', packName: 'remote', locale: 'en' },
      }),
      10,
    );
    resetContentStore();
    expect(useContentStore.getState().source).toBe('bundled');
    expect(useContentStore.getState().installedVersion).toBeNull();
  });
});
