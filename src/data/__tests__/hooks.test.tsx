import { describe, expect, it } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { useContentPack } from '@/data/hooks';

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
  it('resolves the bundled pack offline through the query layer', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useContentPack(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.meta.schemaVersion).toBe(1);
    expect(Array.isArray(result.current.data?.skills)).toBe(true);
    expect(result.current.data?.meta.version).toBe('0.1.0');
  });
});
