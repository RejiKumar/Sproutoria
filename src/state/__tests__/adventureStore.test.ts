import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { AdventureDefinition, ContentPack } from '@/data/model/content';
import {
  isPersistedAdventure,
  restoreAdventure,
  type PersistedAdventure,
} from '@/adventure/persistence';
import { useAuthStore } from '@/auth/store';
import { emptyProgression } from '@/progression';
import {
  hydrateAdventureStore,
  selectPersistedRun,
  useAdventureStore,
  type AdventureAction,
} from '@/state/adventureStore';

const mockPersistAdventureRun = jest
  .fn<
    (
      parentUid: string | null,
      childId: string,
      snapshot: PersistedAdventure,
      now: number,
    ) => Promise<void>
  >()
  .mockResolvedValue(undefined);
const mockRemoveAdventureRun = jest
  .fn<(parentUid: string | null, childId: string, adventureId: string) => Promise<void>>()
  .mockResolvedValue(undefined);
const mockLoadAdventureRuns = jest
  .fn<(parentUid: string | null) => Promise<Record<string, PersistedAdventure>>>()
  .mockResolvedValue({});

// The factory must not read the mock consts at mock-registration time: they are initialized after
// the hoisted `jest.mock` and after the eager top-level imports force the mocked module to resolve
// (through `@/state/adventureStore`), so a direct reference would capture `undefined`. Delegating
// through a self-contained holder, resolved at call time instead, keeps the mocks live either way.
jest.mock('@/adventure/storePersistence', () => ({
  persistAdventureRun: (...args: Parameters<typeof mockPersistAdventureRun>) =>
    mockPersistAdventureRun(...args),
  removeAdventureRun: (...args: Parameters<typeof mockRemoveAdventureRun>) =>
    mockRemoveAdventureRun(...args),
  loadAdventureRunsForParent: (...args: Parameters<typeof mockLoadAdventureRuns>) =>
    mockLoadAdventureRuns(...args),
}));

const PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'store-test', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: [] }],
  levels: [
    { id: 'level-1', gameId: 'game-count', order: 1, questionIds: ['q1', 'q2'] },
    { id: 'level-2', gameId: 'game-count', order: 2, questionIds: ['q3'] },
  ],
  questions: [
    {
      id: 'q1',
      gameId: 'game-count',
      order: 1,
      kind: 'pick-one',
      prompt: 'One',
      options: ['a', 'b'],
    },
    {
      id: 'q2',
      gameId: 'game-count',
      order: 2,
      kind: 'pick-one',
      prompt: 'Two',
      options: ['c', 'd'],
    },
    {
      id: 'q3',
      gameId: 'game-count',
      order: 3,
      kind: 'pick-one',
      prompt: 'Three',
      options: ['e', 'f'],
    },
  ],
  rewards: [{ id: 'reward-badge', kind: 'badge', name: 'Trail Badge' }],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
  locations: [],
};

const ADVENTURE: AdventureDefinition = {
  id: 'adventure-a',
  title: 'The Wobbly Bridge',
  framing: 'Cross it.',
  stages: [
    { id: 'stage-1', gameId: 'game-count', levelId: 'level-1', title: 'Planks' },
    { id: 'stage-2', gameId: 'game-count', levelId: 'level-2', title: 'Steps' },
  ],
  rewardIds: ['reward-badge'],
  locationId: 'loc',
};

function send(event: AdventureAction, childId = 'slot0'): void {
  useAdventureStore.getState().dispatch({
    pack: PACK,
    progress: emptyProgression(),
    adventure: ADVENTURE,
    childId,
    event,
  });
}

function snapshot(childId = 'slot0'): PersistedAdventure | undefined {
  return useAdventureStore.getState().runsByChild[childId]?.[ADVENTURE.id];
}

/** Answers the in-flight stage to completion by walking the restored run, exactly as the app does. */
function playStageToCompletion(childId = 'slot0'): void {
  let restored = snapshot(childId)
    ? restoreAdventure(PACK, emptyProgression(), ADVENTURE, snapshot(childId))
    : null;
  while (restored && restored.phase === 'awaiting-answers' && restored.current) {
    const question = restored.current.session.questions[restored.current.session.currentIndex];
    send({ type: 'submit-answer', answer: question?.options?.[0] ?? 'x' }, childId);
    restored = snapshot(childId)
      ? restoreAdventure(PACK, emptyProgression(), ADVENTURE, snapshot(childId))
      : null;
  }
}

describe('useAdventureStore', () => {
  beforeEach(() => {
    useAdventureStore.setState({ runsByChild: {}, isHydrated: false });
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-1' });
    mockPersistAdventureRun.mockClear();
  });

  it('starts an adventure, persists it under the child, and keeps a deterministic session id', () => {
    send({ type: 'start', now: 1 });
    send({ type: 'begin-questions' });

    const stored = snapshot()!;
    expect(stored.phase).toBe('awaiting-answers');
    expect(stored.startedAt).toBe(1);
    // The session id is minted by the store from (child, adventure, stage) — a screen can never see it.
    expect(stored.current?.session.id).toBe('slot0:adventure:adventure-a:stage:stage-1');
    expect(isPersistedAdventure(JSON.parse(JSON.stringify(stored)))).toBe(true);

    const [parentUid, childId, storedSnapshot, now] = mockPersistAdventureRun.mock.calls[0] as [
      string,
      string,
      PersistedAdventure,
      number,
    ];
    expect(parentUid).toBe('uid-1');
    expect(childId).toBe('slot0');
    expect(storedSnapshot.phase).toBe('stage-start');
    expect(now).toBe(1);

    // Every dispatch persists; the latest write carries the full post-begin state.
    const calls = mockPersistAdventureRun.mock.calls as [
      string,
      string,
      PersistedAdventure,
      number,
    ][];
    const [lastParent, lastChild, lastSnapshot] = calls[calls.length - 1];
    expect(lastParent).toBe('uid-1');
    expect(lastChild).toBe('slot0');
    expect(lastSnapshot).toEqual(stored);
  });

  it('persists under a null parent when signed out, but still keeps the run locally', () => {
    useAuthStore.setState({ status: 'signedOut', uid: null });
    send({ type: 'start', now: 1 });
    expect(snapshot()?.phase).toBe('stage-start');
    const call = mockPersistAdventureRun.mock.calls[0] as [string | null, string, unknown, number];
    expect(call[0]).toBeNull();
  });

  it('plays an adventure to completion through dispatch alone', () => {
    send({ type: 'start', now: 1 });
    send({ type: 'begin-questions' });
    playStageToCompletion();
    expect(snapshot()?.phase).toBe('stage-complete');
    expect(snapshot()?.stages.map((s) => s.stageId)).toEqual(['stage-1']);

    send({ type: 'advance', now: 200 });
    send({ type: 'begin-questions' });
    expect(snapshot()?.current?.session.id).toBe('slot0:adventure:adventure-a:stage:stage-2');
    playStageToCompletion();

    send({ type: 'enter-finale' });
    expect(snapshot()?.phase).toBe('finale');
    // The finale grants nothing through the store: rewards arrive with the completion grant.
    send({ type: 'complete-finale', now: 500 });
    expect(snapshot()?.phase).toBe('complete');
    expect(snapshot()?.completedAt).toBe(500);
  });

  it('refuses to advance past the last stage: the finale must be named', () => {
    send({ type: 'start', now: 1 });
    send({ type: 'begin-questions' });
    playStageToCompletion();
    send({ type: 'advance', now: 200 });
    send({ type: 'begin-questions' });
    playStageToCompletion();

    const callsBefore = mockPersistAdventureRun.mock.calls.length;
    const before = snapshot();
    send({ type: 'advance', now: 999 });
    expect(snapshot()).toEqual(before);
    expect(snapshot()?.phase).toBe('stage-complete');
    expect(mockPersistAdventureRun.mock.calls.length).toBe(callsBefore);
  });

  it('is a no-op without a child, and scopes runs per child', () => {
    const before = mockPersistAdventureRun.mock.calls.length;
    useAdventureStore.getState().dispatch({
      pack: PACK,
      progress: emptyProgression(),
      adventure: ADVENTURE,
      childId: null,
      event: { type: 'start', now: 1 },
    });
    expect(mockPersistAdventureRun.mock.calls.length).toBe(before);
    expect(snapshot('slot0')).toBeUndefined();

    send({ type: 'start', now: 1 }, 'slot0');
    send({ type: 'start', now: 1 }, 'slot1');
    expect(Object.keys(useAdventureStore.getState().runsByChild).sort()).toEqual([
      'slot0',
      'slot1',
    ]);
  });

  it('resumes a persisted mid-stage run on the exact question it stopped at', () => {
    send({ type: 'start', now: 1 });
    send({ type: 'begin-questions' });
    send({ type: 'submit-answer', answer: 'a' }); // q1 correct
    const midStage = snapshot()!;
    expect(midStage.current?.session.attempts).toHaveLength(1);
    expect(midStage.phase).toBe('awaiting-answers');

    // A relaunch wipes the cache; hydration replays what SQLite held.
    useAdventureStore.setState({ runsByChild: {} });
    mockPersistAdventureRun.mockClear();
    useAdventureStore.getState().hydrate({ slot0: { [ADVENTURE.id]: midStage } });

    // The next answer continues q2 (the id and the attempt survived the round-trip).
    send({ type: 'submit-answer', answer: 'c' });
    expect(snapshot()?.phase).toBe('stage-complete');
    expect(snapshot()?.current?.session.id).toBe('slot0:adventure:adventure-a:stage:stage-1');
  });

  it('hydrates the whole cache and exposes persisted runs through the selector', () => {
    send({ type: 'start', now: 1 });
    const stored = snapshot()!;
    useAdventureStore.setState({ runsByChild: {}, isHydrated: false });
    hydrateAdventureStore({ slot0: { [ADVENTURE.id]: stored } });

    expect(useAdventureStore.getState().isHydrated).toBe(true);
    expect(selectPersistedRun(useAdventureStore.getState(), 'slot0', ADVENTURE.id)).toEqual(stored);
    expect(selectPersistedRun(useAdventureStore.getState(), 'slot0', 'nope')).toBeUndefined();
    expect(selectPersistedRun(useAdventureStore.getState(), 'slot9', ADVENTURE.id)).toBeUndefined();
    expect(selectPersistedRun(useAdventureStore.getState(), null, ADVENTURE.id)).toBeUndefined();
  });
});
