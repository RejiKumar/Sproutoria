import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { createRepositories, runMigrations, type Repositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { useChildProfiles, useCreateChild, useDeleteChild } from '@/parents/hooks';
import type { ChildProfile } from '@/parents/types/profile';
import { getRepositories, pullAppChildren, requestAppSync } from '@/sync/runtime';

jest.mock('@/auth/store', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ status: 'signedIn', uid: 'uid-hook' }),
}));

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
  pullAppChildren: jest.fn(),
  requestAppSync: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;
const mockPullAppChildren = pullAppChildren as jest.Mock<(uid: string) => Promise<void>>;
const mockRequestAppSync = requestAppSync as jest.Mock<() => void>;

function profile(childId: string, nickname: string): ChildProfile {
  return {
    childId,
    nickname,
    avatarId: 'sprout-flower',
    ageBand: 'early',
    createdAt: 1,
    updatedAt: 1,
  };
}

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper, client };
}

describe('parent hooks (SQLite + outbox)', () => {
  let repos: Repositories;

  beforeEach(async () => {
    jest.clearAllMocks();
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
  });

  it('useChildProfiles reads children from local SQLite and pulls in the background', async () => {
    await repos.children.upsert(profile('slot0', 'Mia'), 'uid-hook');
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useChildProfiles(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockPullAppChildren).toHaveBeenCalledWith('uid-hook');
    expect(result.current.data?.length).toBe(1);
    expect(result.current.data?.[0].nickname).toBe('Mia');
  });

  it('useCreateChild writes locally, enqueues a child.upsert op, and refreshes the list', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(
      () => ({ list: useChildProfiles(), create: useCreateChild() }),
      { wrapper },
    );

    await act(async () => {
      await result.current.create.mutateAsync({
        nickname: 'Leo',
        avatarId: 'sprout-sun',
        ageBand: 'middle',
      });
    });

    await waitFor(() => expect(result.current.create.data?.profile?.childId).toBe('slot0'));
    await waitFor(() => expect(result.current.list.data?.length).toBe(1));
    expect((await repos.children.listByParent('uid-hook'))[0].nickname).toBe('Leo');
    const pending = await repos.sync.listPending();
    expect(pending.map((op) => op.kind)).toEqual(['child.upsert']);
    expect(mockRequestAppSync).toHaveBeenCalled();
  });

  it('useCreateChild returns limit-reached when all three slots are taken', async () => {
    for (const slot of ['slot0', 'slot1', 'slot2'] as const) {
      await repos.children.upsert(profile(slot, slot.toUpperCase()), 'uid-hook');
    }
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useCreateChild(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        nickname: 'Denied',
        avatarId: 'sprout-sun',
        ageBand: 'early',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.error?.kind).toBe('limit-reached');
    expect(await repos.sync.countPending()).toBe(0);
  });

  it('useDeleteChild removes local data and enqueues a child.delete op', async () => {
    await repos.children.upsert(profile('slot0', 'Mia'), 'uid-hook');
    const { wrapper } = createWrapper();
    const { result } = await renderHook(
      () => ({ list: useChildProfiles(), remove: useDeleteChild() }),
      { wrapper },
    );

    await act(async () => {
      await result.current.remove.mutateAsync('slot0');
    });

    await waitFor(() => expect(result.current.remove.isSuccess).toBe(true));
    expect(await repos.children.get('slot0', 'uid-hook')).toBeNull();
    await waitFor(() => expect(result.current.list.data?.length).toBe(0));
    const pending = await repos.sync.listPending();
    expect(pending.map((op) => op.kind)).toEqual(['child.delete']);
  });

  it('useDeleteChild reports not-found for a child that does not exist', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useDeleteChild(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('slot0');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.error?.kind).toBe('not-found');
    expect(await repos.sync.countPending()).toBe(0);
  });
});
