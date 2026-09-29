import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import PlayRoute from '../../../app/play/[gameId]';
import { useBillingStore } from '@/billing/store';
import { useProgressionStore } from '@/state/progressionStore';

const mockUseContentPack = jest.fn();
const mockStore = jest.fn<(selector: (state: Record<string, unknown>) => unknown) => unknown>();
let mockParams: Record<string, string> = { gameId: 'game-1' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

jest.mock('@/parents', () => ({
  useActiveChild: () => ({ activeChildId: 'slot0', profile: null }),
}));

jest.mock('@/state/playSessionStore', () => ({
  usePlaySessionStore: (selector?: (state: Record<string, unknown>) => unknown) =>
    mockStore(selector ?? ((state: Record<string, unknown>) => state)),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

const pack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }],
  levels: [{ id: 'level-1', gameId: 'game-1', order: 1, questionIds: ['q1'], rewardIds: [] }],
  questions: [
    { id: 'q1', gameId: 'game-1', order: 1, kind: 'pick-one', prompt: 'Pick', options: ['a', 'b'] },
  ],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

function stubStore(session: unknown) {
  mockStore.mockImplementation((selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      session,
      startSession: jest.fn().mockImplementation(() => session),
      submitAnswer: jest.fn(),
      done: jest.fn(),
    }),
  );
}

describe('PlayRoute', () => {
  beforeEach(() => {
    mockParams = { gameId: 'game-1' };
    useBillingStore.setState({ owned: [], catalog: [], status: 'loading' });
    useProgressionStore.setState({ progressByChild: {} });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows an error state with retry when the pack fails to load', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('invalid pack'),
      refetch: jest.fn(),
      data: undefined,
    });
    stubStore(null);
    await render(<PlayRoute />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    fireEvent.press(screen.getByText('Retry'));
  });

  it('shows an empty state for an unknown game id', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: { ...pack, games: [] },
      refetch: jest.fn(),
    });
    stubStore(null);
    await render(<PlayRoute />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Game not available')).toBeTruthy();
    expect(mockStore).toHaveBeenCalled();
  });

  it('starts a session and renders the question for a known game', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    const startSession = jest.fn();
    mockStore.mockImplementation((selector: (state: Record<string, unknown>) => unknown) =>
      selector({
        session: {
          id: 'session-1',
          gameId: 'game-1',
          gameName: 'Counting',
          levelId: 'level-1',
          levelOrder: 1,
          state: 'active',
          questions: pack.questions,
          currentIndex: 0,
          attempts: [],
          startedAt: 0,
          questionStartedAt: 0,
          limitSeconds: 30,
          score: 0,
          accuracy: 0,
          rewarded: [],
        },
        startSession,
        submitAnswer: jest.fn(),
        done: jest.fn(),
      }),
    );
    await render(<PlayRoute />, { wrapper: SafeAreaWrapper });
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Pick')).toBeTruthy();
  });

  it('starts the requested unlocked level when ?level=N is provided', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: {
        ...pack,
        levels: [
          { id: 'level-1', gameId: 'game-1', order: 1, questionIds: ['q1'], rewardIds: [] },
          { id: 'level-2', gameId: 'game-1', order: 2, questionIds: ['q2'], rewardIds: [] },
        ],
        questions: [
          {
            id: 'q1',
            gameId: 'game-1',
            order: 1,
            kind: 'pick-one',
            prompt: 'Pick',
            options: ['a', 'b'],
          },
          {
            id: 'q2',
            gameId: 'game-1',
            order: 1,
            kind: 'pick-one',
            prompt: 'Pick two',
            options: ['a', 'b'],
          },
        ],
      },
      refetch: jest.fn(),
    });
    mockParams = { gameId: 'game-1', level: '2' };
    useProgressionStore.setState({
      progressByChild: {
        slot0: {
          version: 1,
          totalXp: 0,
          totalStars: 0,
          games: {
            'game-1': {
              plays: 1,
              xpEarned: 0,
              starsEarned: 0,
              levels: {
                'level-1': {
                  plays: 1,
                  bestScore: 100,
                  bestAccuracy: 1,
                  bestStars: 1,
                  lastCompletedAt: 1,
                },
              },
              lastPlayedAt: 1,
            },
          },
          collectedRewardIds: [],
          achievedKeys: [],
          skills: {},
          sessions: [],
          updatedAt: null,
          rewardedUnlocks: [],
          completedSessionIds: [],
          startedLevelIds: [],
          completedAdventureIds: [],
          completedQuestIds: [],
          taughtPromptIds: [],
          demonstratedMisconceptionTags: [],
        },
      },
    });
    const startSession = jest.fn();
    mockStore.mockImplementation((selector: (state: Record<string, unknown>) => unknown) =>
      selector({
        session: null,
        startSession,
        submitAnswer: jest.fn(),
        done: jest.fn(),
      }),
    );
    await render(<PlayRoute />, { wrapper: SafeAreaWrapper });
    expect(startSession).toHaveBeenCalledWith(
      expect.objectContaining({
        level: expect.objectContaining({ id: 'level-2' }),
      }),
    );
  });

  it('marks the level started so the world can show it in progress', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    const startSession = jest.fn();
    mockStore.mockImplementation((selector: (state: Record<string, unknown>) => unknown) =>
      selector({
        session: null,
        startSession,
        submitAnswer: jest.fn(),
        done: jest.fn(),
      }),
    );
    await render(<PlayRoute />, { wrapper: SafeAreaWrapper });
    expect(startSession).toHaveBeenCalledTimes(1);
    // `markStarted` is an action on the real store, so assert the state it left behind.
    expect(useProgressionStore.getState().progressByChild.slot0?.startedLevelIds).toEqual([
      'level-1',
    ]);
  });

  it('locks a premium game the account does not own and starts no session', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: {
        ...pack,
        games: [
          { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: true },
        ],
      },
      refetch: jest.fn(),
    });
    const startSession = jest.fn();
    mockStore.mockImplementation((selector: (state: Record<string, unknown>) => unknown) =>
      selector({
        session: null,
        startSession,
        submitAnswer: jest.fn(),
        done: jest.fn(),
      }),
    );
    await render(<PlayRoute />, { wrapper: SafeAreaWrapper });
    expect(await screen.findByTestId('premium-lock')).toBeTruthy();
    expect(
      screen.getByText('This is a premium extra for parents. Ask a parent to unlock it.'),
    ).toBeTruthy();
    expect(startSession).not.toHaveBeenCalled();
  });
});
