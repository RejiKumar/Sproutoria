import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act } from '@testing-library/react-native';

import { useAuthStore } from '@/auth/store';
import { persistCreation } from '@/creation/persistence';
import { hydrateCreationStore, useCreationStore } from '@/creation/store';
import type { Creation, CreationDraft } from '@/creation/types';

jest.mock('@/creation/persistence', () => ({
  persistCreation: jest.fn(),
}));

const mockPersistCreation = persistCreation as jest.Mock<() => Promise<void>>;

function draft(overrides: Partial<CreationDraft> = {}): CreationDraft {
  return {
    childId: 'slot0',
    kind: 'story' as const,
    packName: 'counting island',
    levelId: 'level-3',
    gameId: 'game-count',
    title: 'The Lost Tunnel',
    input: 'Once, a sprout found a tunnel.',
    ...overrides,
  };
}

describe('creation store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'signedOut', uid: null });
    useCreationStore.setState({ byChild: {}, isHydrated: false });
  });

  it('hydrates from local persistence, flipping isHydrated', () => {
    const existing: Creation = { ...draft(), id: 'slot0:story:level-1:1', createdAt: 1 };

    act(() => {
      hydrateCreationStore({ slot0: [existing] });
    });

    expect(useCreationStore.getState().isHydrated).toBe(true);
    expect(useCreationStore.getState().byChild.slot0).toEqual([existing]);
  });

  it('saves a creation for the active child, newest first, and persists it', () => {
    hydrateCreationStore({});

    act(() => {
      useCreationStore.getState().saveCreation(draft());
    });

    const created = useCreationStore.getState().byChild.slot0[0];
    expect(created.title).toBe('The Lost Tunnel');
    expect(created.id).toMatch(/^slot0:story:level-3:\d+$/);
    // A signed-out parent stays fully local: the write still lands in local SQLite under ''.
    expect(mockPersistCreation).toHaveBeenCalledWith('', created);
  });

  it('keeps creations scoped per child and never mixes children', () => {
    hydrateCreationStore({});

    act(() => {
      useCreationStore.getState().saveCreation(draft());
      useCreationStore.getState().saveCreation(draft({ childId: 'slot1' }));
    });

    expect(Object.keys(useCreationStore.getState().byChild).sort()).toEqual(['slot0', 'slot1']);
    expect(useCreationStore.getState().byChild.slot0).toHaveLength(1);
    expect(useCreationStore.getState().byChild.slot1).toHaveLength(1);
  });
});
