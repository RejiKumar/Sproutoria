import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useAuthStore } from '@/auth/store';
import { bootstrapContent, refreshAppContent } from '@/content/service';
import { createRepositories, runMigrations, type Repositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { useLocalFirstBootstrap } from '@/db/bootstrap';
import { loadProgressionForParent } from '@/db/persistence';
import { hydrateProgressStore } from '@/state/progressionStore';
import { getRepositories, pullAppChildren } from '@/sync/runtime';

jest.mock('@/auth/store', () => ({
  useAuthStore: jest.fn(),
}));

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
  pullAppChildren: jest.fn(),
}));

jest.mock('@/content/service', () => ({
  bootstrapContent: jest.fn(),
  refreshAppContent: jest.fn(),
}));

jest.mock('@/db/persistence', () => ({
  loadProgressionForParent: jest.fn(),
}));

jest.mock('@/state/progressionStore', () => ({
  hydrateProgressStore: jest.fn(),
}));

const mockUseAuthStore = useAuthStore as unknown as jest.Mock<
  (selector: (state: unknown) => unknown) => unknown
>;
const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;
const mockBootstrapContent = bootstrapContent as jest.Mock<
  (repos: Repositories) => Promise<boolean>
>;
const mockRefreshAppContent = refreshAppContent as jest.Mock<
  (repos: Repositories) => Promise<boolean>
>;
const mockPullAppChildren = pullAppChildren as jest.Mock<(uid: string) => Promise<void>>;
const mockLoadProgression = loadProgressionForParent as jest.Mock<
  () => Promise<Record<string, unknown>>
>;
const mockHydrate = hydrateProgressStore as jest.Mock;

function setAuthSignedIn(): void {
  mockUseAuthStore.mockImplementation((selector) =>
    selector({ status: 'signedIn', uid: 'uid-boot' }),
  );
}

function setAuthSignedOut(): void {
  mockUseAuthStore.mockImplementation((selector) => selector({ status: 'signedOut', uid: null }));
}

let appStateHandler: ((state: AppStateStatus) => void) | null = null;

describe('useLocalFirstBootstrap', () => {
  let repos: Repositories;

  beforeEach(async () => {
    jest.clearAllMocks();
    appStateHandler = null;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      type: string,
      handler: (state: AppStateStatus) => void,
    ) => {
      expect(type).toBe('change');
      appStateHandler = handler;
      return { remove };
    }) as typeof AppState.addEventListener);
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
    mockBootstrapContent.mockResolvedValue(false);
    mockRefreshAppContent.mockResolvedValue(true);
    mockLoadProgression.mockResolvedValue({});
  });

  it('signed-in boot replays content, hydrates progression, pulls children and refreshes once', async () => {
    setAuthSignedIn();

    await renderHook(() => useLocalFirstBootstrap());

    await waitFor(() => expect(mockRefreshAppContent).toHaveBeenCalledTimes(1));
    expect(mockBootstrapContent).toHaveBeenCalledWith(repos);
    expect(mockPullAppChildren).toHaveBeenCalledWith('uid-boot');
    expect(mockHydrate).toHaveBeenCalledWith({});
    expect(mockRefreshAppContent.mock.calls[0][0]).toBe(repos);
  });

  it('signed-in foreground resume re-checks the remote content channel', async () => {
    setAuthSignedIn();

    await renderHook(() => useLocalFirstBootstrap());
    await waitFor(() => expect(mockRefreshAppContent).toHaveBeenCalledTimes(1));

    await act(async () => {
      appStateHandler?.('background');
      appStateHandler?.('active');
    });

    await waitFor(() => expect(mockRefreshAppContent).toHaveBeenCalledTimes(2));
  });

  it('coalesces rapid foreground re-entries while a refresh is in flight', async () => {
    setAuthSignedIn();

    await renderHook(() => useLocalFirstBootstrap());
    await waitFor(() => expect(mockRefreshAppContent).toHaveBeenCalledTimes(1));

    await act(async () => {
      appStateHandler?.('background');
      appStateHandler?.('active');
      appStateHandler?.('background');
      appStateHandler?.('active');
    });

    await waitFor(() => expect(mockRefreshAppContent).toHaveBeenCalledTimes(2));
  });

  it('signed-out boot stays zero-network even across foreground events', async () => {
    setAuthSignedOut();

    await renderHook(() => useLocalFirstBootstrap());

    await act(async () => {
      appStateHandler?.('background');
    });
    expect(mockRefreshAppContent).not.toHaveBeenCalled();
    await act(async () => {
      appStateHandler?.('active');
    });
    expect(mockRefreshAppContent).not.toHaveBeenCalled();
    expect(mockPullAppChildren).not.toHaveBeenCalled();
    expect(mockBootstrapContent).toHaveBeenCalledWith(repos);
    expect(mockHydrate).toHaveBeenCalledWith({});
  });
});
