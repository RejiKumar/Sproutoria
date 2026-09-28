import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { useAuthStore } from '@/auth/store';
import { createRepositories, runMigrations, type Repositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { buildPack } from '@/progression/__tests__/fixtures';
import { emptyProgression, type SessionOutcome } from '@/progression/types';
import { hydrateProgressStore, useProgressionStore } from '@/state/progressionStore';
import { getRepositories, requestAppSync } from '@/sync/runtime';

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
  requestAppSync: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;
const mockRequestAppSync = requestAppSync as jest.Mock<() => void>;

const PACK = buildPack();

/** Each default call is a distinct play session, so repeat calls both count. */
let outcomeCounter = 0;

function outcome(partial: Partial<SessionOutcome>): SessionOutcome {
  outcomeCounter += 1;
  return {
    gameId: 'game-count',
    levelId: 'count-level-1',
    levelOrder: 1,
    score: 10,
    accuracy: 1,
    correct: 5,
    total: 5,
    rewardedIds: [],
    completedAt: 100,
    sessionId: `store-session-${outcomeCounter}`,
    ...partial,
  };
}

describe('progression store (transient, SQLite + outbox backed)', () => {
  let repos: Repositories;

  beforeEach(async () => {
    jest.clearAllMocks();
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
    useProgressionStore.setState({ isHydrated: false, progressByChild: {} });
  });

  it('hydrates from local persistence and flips isHydrated', () => {
    hydrateProgressStore({ slot0: { ...emptyProgression(), totalXp: 40 } });

    const state = useProgressionStore.getState();
    expect(state.isHydrated).toBe(true);
    expect(state.progressByChild.slot0.totalXp).toBe(40);
  });

  it('keeps a signed-out parent fully local: no outbox, no sync request', async () => {
    useAuthStore.setState({ status: 'signedOut', uid: null });
    const before = await repos.sync.countPending();

    act(() => {
      useProgressionStore.getState().recordOutcome(outcome({ completedAt: 5 }), PACK, 'slot0');
    });

    expect(useProgressionStore.getState().progressByChild.slot0.sessions.length).toBe(1);
    expect(requestAppSync).not.toHaveBeenCalled();
    expect(await repos.sync.countPending()).toBe(before);
  });

  it('persists a signed-in session to SQLite and enqueues progression + session ops', async () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().recordOutcome(outcome({ completedAt: 5 }), PACK, 'slot0');
    });
    await waitFor(() => expect(mockRequestAppSync).toHaveBeenCalledTimes(1));
    expect((await repos.progression.get('uid-prog', 'slot0'))?.revision).toBe(1);

    act(() => {
      useProgressionStore.getState().recordOutcome(outcome({ completedAt: 6 }), PACK, 'slot0');
    });
    await waitFor(() => expect(mockRequestAppSync).toHaveBeenCalledTimes(2));

    const stored = await repos.progression.get('uid-prog', 'slot0');
    expect(stored?.revision).toBe(2);
    expect(stored?.state.sessions.length).toBe(2);
    await waitFor(() => expect(repos.sessions.countByChild('uid-prog', 'slot0')).resolves.toBe(2));

    const pending = await repos.sync.listPending();
    const kinds = pending.map((op) => op.kind);
    expect(kinds).toContain('progression.sync');
    // Repeated appends for the same child coalesce into a single progression op.
    const progressionOps = pending.filter((op) => op.kind === 'progression.sync');
    const sessionOps = pending.filter((op) => op.kind === 'session.append');
    const playerXp = useProgressionStore.getState().progressByChild.slot0.totalXp;
    expect(playerXp).toBeGreaterThan(0);
    expect(progressionOps.length).toBe(1);
    expect(sessionOps.length).toBe(2);
  });

  it('recordResult maps a SessionResult through outcomeFromResult before persisting', async () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().recordResult(
        {
          gameId: 'game-count',
          gameName: 'Counting',
          levelId: 'count-level-1',
          levelOrder: 1,
          sessionId: 'store-session-1',
          attempts: [],
          score: 10,
          accuracy: 1,
          rewarded: [],
        },
        PACK,
        'slot0',
        42,
      );
    });

    await waitFor(() => expect(requestAppSync).toHaveBeenCalled());
    const stored = await repos.progression.get('uid-prog', 'slot0');
    expect(stored?.state.sessions[0].completedAt).toBe(42);
  });
});
