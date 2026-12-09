import { afterEach, describe, expect, it } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { makePack } from '@/content/__tests__/fixtures';
import { resetContentStore, useContentStore } from '@/content/store';
import { useContentPack } from '@/data/hooks';
import bundled from '@/data/bundled/content-pack.json';

const BUNDLED_VERSION = (bundled as { meta: { version: string } }).meta.version;

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper };
}

describe('useContentPack', () => {
  afterEach(() => {
    resetContentStore();
  });

  it('resolves the bundled pack offline through the query layer', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useContentPack(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.meta.schemaVersion).toBe(1);
    expect(Array.isArray(result.current.data?.skills)).toBe(true);
    expect(result.current.data?.meta.version).toBe(BUNDLED_VERSION);
  });

  it('serves an installed remote pack once the store updates', async () => {
    const { wrapper } = createWrapper();
    const remote = makePack({
      meta: { schemaVersion: 1, version: '0.5.0', packName: 'remote', locale: 'en' },
    });
    useContentStore.getState().installRemotePack(remote, 1);
    const { result } = await renderHook(() => useContentPack(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.meta.version).toBe('0.5.0');
  });
});
