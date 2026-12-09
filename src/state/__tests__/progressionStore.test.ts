import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { useAuthStore } from '@/auth/store';
import { createRepositories, runMigrations, type Repositories } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { buildPack } from '@/progression/__tests__/fixtures';
import { levelIsInProgress } from '@/progression/levelGate';
import { emptyProgression, type ProgressionState, type SessionOutcome } from '@/progression/types';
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

  it('hydrates missing or malformed session logs safely', () => {
    const missingSessions = { totalXp: 12, totalStars: 3 };
    const malformedSessions = { totalStars: 5, sessions: 'not-an-array' };
    useProgressionStore.getState().hydrate({
      slot0: missingSessions as unknown as ProgressionState,
      slot1: malformedSessions as unknown as ProgressionState,
    });

    const state = useProgressionStore.getState();
    expect(state.progressByChild.slot0.sessions).toEqual([]);
    expect(state.progressByChild.slot0.totalXp).toBe(12);
    expect(state.progressByChild.slot1.sessions).toEqual([]);
    expect(state.progressByChild.slot1.totalStars).toBe(5);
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

  it('recordUnlock persists the gate opening without inventing a session', async () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().recordUnlock('count-level-2', 'slot0', 77);
    });

    // An unlock is a durable parent decision, so it must survive a restart.
    await waitFor(() => expect(requestAppSync).toHaveBeenCalled());
    const stored = await repos.progression.get('uid-prog', 'slot0');
    expect(stored?.state.rewardedUnlocks).toEqual(['count-level-2']);
    // Nothing was played, so a sessions row would report a game the child never ran.
    expect(await repos.sessions.countByChild('uid-prog', 'slot0')).toBe(0);

    hydrateProgressStore({ slot0: stored!.state });
    expect(useProgressionStore.getState().progressByChild.slot0.rewardedUnlocks).toEqual([
      'count-level-2',
    ]);
  });

  it('markStarted persists so an interrupted level still reports in-progress after a restart', async () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().markStarted('count-level-2', 'slot0', 55);
    });

    await waitFor(() => expect(requestAppSync).toHaveBeenCalled());
    const stored = await repos.progression.get('uid-prog', 'slot0');
    expect(stored?.state.startedLevelIds).toEqual(['count-level-2']);
    // Starting a level is not a play, so it must not append a session row.
    expect(await repos.sessions.countByChild('uid-prog', 'slot0')).toBe(0);

    // A cold start replays SQLite, and the world still sees the level as in progress.
    useProgressionStore.setState({ isHydrated: false, progressByChild: {} });
    hydrateProgressStore({ slot0: stored!.state });
    const rehydrated = useProgressionStore.getState().progressByChild.slot0;
    const level = PACK.levels.find((entry) => entry.id === 'count-level-2');
    expect(level).toBeDefined();
    expect(levelIsInProgress(rehydrated, level!)).toBe(true);
  });

  it('markStarted is a no-op for a level that is already started', async () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().markStarted('count-level-2', 'slot0', 1);
    });
    await waitFor(() => expect(requestAppSync).toHaveBeenCalledTimes(1));
    mockRequestAppSync.mockClear();

    act(() => {
      useProgressionStore.getState().markStarted('count-level-2', 'slot0', 2);
    });

    // Re-opening the same level must not queue a redundant write.
    expect(mockRequestAppSync).not.toHaveBeenCalled();
    expect(useProgressionStore.getState().progressByChild.slot0.startedLevelIds).toEqual([
      'count-level-2',
    ]);
  });

  it('recordUnlock is a no-op for a level that is already unlocked', async () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().recordUnlock('count-level-2', 'slot0', 1);
    });
    await waitFor(() => expect(requestAppSync).toHaveBeenCalledTimes(1));
    mockRequestAppSync.mockClear();

    act(() => {
      useProgressionStore.getState().recordUnlock('count-level-2', 'slot0', 2);
    });

    // No second write, and the recorded unlock is not duplicated.
    expect(mockRequestAppSync).not.toHaveBeenCalled();
    expect(useProgressionStore.getState().progressByChild.slot0.rewardedUnlocks).toEqual([
      'count-level-2',
    ]);
  });

  it('recordUnlock ignores a child id of null so no childless record is written', () => {
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-prog' });

    act(() => {
      useProgressionStore.getState().recordUnlock('count-level-2', null);
    });

    expect(useProgressionStore.getState().progressByChild).toEqual({});
    expect(mockRequestAppSync).not.toHaveBeenCalled();
  });
});
