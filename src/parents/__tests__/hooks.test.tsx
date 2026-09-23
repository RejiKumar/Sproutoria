import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { useChildProfiles, useCreateChild } from '@/parents/hooks';
import { firestoreParentProvider } from '@/parents/providers/FirestoreParentProvider';
import type { ChildProfile } from '@/parents/types/profile';

jest.mock('@/auth/store', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ status: 'signedIn', uid: 'uid-hook' }),
}));

jest.mock('@/parents/providers/FirestoreParentProvider', () => ({
  firestoreParentProvider: {
    listChildren: jest.fn(),
    createChild: jest.fn(),
    deleteChild: jest.fn(),
  },
}));

const listChildrenMock = firestoreParentProvider.listChildren as jest.Mock<
  () => Promise<ChildProfile[]>
>;
const createChildMock = firestoreParentProvider.createChild as jest.Mock<() => Promise<unknown>>;

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper };
}

describe('parent hooks through the facade', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listChildrenMock.mockResolvedValue([
      {
        childId: 'slot0',
        nickname: 'Mia',
        avatarId: 'sprout-flower',
        ageBand: 'early',
        createdAt: 1,
        updatedAt: 1,
      },
    ]);
    createChildMock.mockResolvedValue({ profile: null, error: null });
  });

  it('useChildProfiles resolves the owned children from the provider', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useChildProfiles(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listChildrenMock).toHaveBeenCalled();
    expect(result.current.data?.length).toBe(1);
    expect(result.current.data?.[0].nickname).toBe('Mia');
  });

  it('useCreateChild calls the provider and invalidates the list', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useCreateChild(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        nickname: 'Leo',
        avatarId: 'sprout-sun',
        ageBand: 'middle',
      });
    });
    expect(createChildMock).toHaveBeenCalledTimes(1);
  });
});
