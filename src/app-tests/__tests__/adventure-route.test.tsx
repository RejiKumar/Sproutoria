import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import AdventureRoute from '../../../app/adventure/[adventureId]';
import { useAuthStore } from '@/auth/store';
import { useProgressionStore } from '@/state/progressionStore';
import { useAdventureStore } from '@/state/adventureStore';
import type { ContentPack } from '@/data/model/content';

const mockUseContentPack = jest.fn();
const mockUseActiveChild = jest.fn();
let mockParams: Record<string, string> = { adventureId: 'adventure-a' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

const mockPersistAdventureRun = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockRemoveAdventureRun = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockLoadAdventureRuns = jest.fn<() => Promise<Record<string, never>>>().mockResolvedValue({});

// See adventureStore.test.ts: the consts are initialized after the hoisted `jest.mock` and the eager
// top-level imports, so the factory must delegate at call time rather than capture them directly.
jest.mock('@/adventure/storePersistence', () => ({
  persistAdventureRun: (...args: Parameters<typeof mockPersistAdventureRun>) =>
    mockPersistAdventureRun(...args),
  removeAdventureRun: (...args: Parameters<typeof mockRemoveAdventureRun>) =>
    mockRemoveAdventureRun(...args),
  loadAdventureRunsForParent: (...args: Parameters<typeof mockLoadAdventureRuns>) =>
    mockLoadAdventureRuns(...args),
}));

const mockPersistProgressAfterOutcome = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockPersistProgressState = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockLoadProgressionForParent = jest
  .fn<() => Promise<Record<string, never>>>()
  .mockResolvedValue({});

jest.mock('@/db/persistence', () => ({
  persistProgressAfterOutcome: (...args: Parameters<typeof mockPersistProgressAfterOutcome>) =>
    mockPersistProgressAfterOutcome(...args),
  persistProgressState: (...args: Parameters<typeof mockPersistProgressState>) =>
    mockPersistProgressState(...args),
  loadProgressionForParent: (...args: Parameters<typeof mockLoadProgressionForParent>) =>
    mockLoadProgressionForParent(...args),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

const pack: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'route-test', locale: 'en' },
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
      prompt: 'How many?',
      options: ['a', 'b'],
    },
    {
      id: 'q2',
      gameId: 'game-count',
      order: 2,
      kind: 'pick-one',
      prompt: 'How many more?',
      options: ['c', 'd'],
    },
    {
      id: 'q3',
      gameId: 'game-count',
      order: 3,
      kind: 'pick-one',
      prompt: 'Through the wind',
      options: ['e', 'f'],
    },
  ],
  rewards: [{ id: 'reward-badge', kind: 'badge', name: 'Trail Badge' }],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
  locations: [{ id: 'loc-village', name: 'Number Village', skillId: 'skill-ful' }],
  adventures: [
    {
      id: 'adventure-a',
      title: 'The Wobbly Bridge',
      framing: 'Cross the wobbly bridge.',
      stages: [
        { id: 'stage-1', gameId: 'game-count', levelId: 'level-1', title: 'Count the planks' },
        { id: 'stage-2', gameId: 'game-count', levelId: 'level-2', title: 'Sneaky steps' },
      ],
      rewardIds: ['reward-badge'],
      locationId: 'loc-village',
    },
  ],
};

/**
 * Answers the running pick-one question correctly by its *value*. The content model pins the correct
 * answer at `options[0]`, but `displayOptions` shuffles the tiles' order so it is never visually
 * pinned first — the correct tile is the one labelled with that value.
 */
async function answerCorrectly(correctValue: string): Promise<void> {
  await waitFor(() => expect(screen.getByLabelText(correctValue)).toBeTruthy(), {
    timeout: 3000,
  });
  fireEvent.press(screen.getByLabelText(correctValue));
}

describe('AdventureRoute', () => {
  beforeEach(() => {
    mockParams = { adventureId: 'adventure-a' };
    useAuthStore.setState({ status: 'signedIn', uid: 'uid-1' });
    useProgressionStore.setState({ progressByChild: {}, isHydrated: true });
    useAdventureStore.setState({ runsByChild: {}, isHydrated: false });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('plays the whole story: begin, stage by stage, finale, completion, and the rewards land once', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });

    await render(<AdventureRoute />, { wrapper: SafeAreaWrapper });

    // Not-started overview names the story and offers the begin action.
    expect(screen.getByTestId('adventure-title')).toBeTruthy();
    expect(screen.getByText('Cross the wobbly bridge.')).toBeTruthy();
    fireEvent.press(screen.getByText('Begin adventure'));

    // Stage 1, two questions. The GameScreen holds each result for a beat before the next question.
    await answerCorrectly('a');
    await waitFor(() => expect(screen.getByText('How many more?')).toBeTruthy(), { timeout: 3000 });
    await answerCorrectly('c');

    // Stage 1 closes out; Continue moves to the next stage.
    await waitFor(() => expect(screen.getByText('Stage complete')).toBeTruthy(), { timeout: 3000 });
    fireEvent.press(screen.getByText('Continue story'));

    // Stage 2, one question; its continue button names the finale because it is the last stage.
    await waitFor(() => expect(screen.getByText('Through the wind')).toBeTruthy(), {
      timeout: 3000,
    });
    await answerCorrectly('e');
    await waitFor(() => expect(screen.getByText('Begin the finale')).toBeTruthy(), {
      timeout: 3000,
    });
    fireEvent.press(screen.getByText('Begin the finale'));

    // Finale shows the declared reward but grants nothing yet.
    await waitFor(() => expect(screen.getByText('The story comes together')).toBeTruthy(), {
      timeout: 3000,
    });
    expect(screen.getByText('Trail Badge')).toBeTruthy();
    fireEvent.press(screen.getByText('Finish the adventure'));

    // Completion card, with the rewards resolved from content.
    await waitFor(() => expect(screen.getByText('Adventure complete')).toBeTruthy(), {
      timeout: 3000,
    });
    expect(screen.getByText('Trail Badge')).toBeTruthy();

    // The durable grant: adventure completed, reward collected, no fabricated level, and exactly
    // the two deterministic stage sessions recorded.
    await waitFor(() => {
      const progress = useProgressionStore.getState().progressByChild['slot0'];
      expect(progress?.completedAdventureIds).toEqual(['adventure-a']);
      expect(progress?.collectedRewardIds).toContain('reward-badge');
    });
    const progress = useProgressionStore.getState().progressByChild['slot0']!;
    expect(Object.keys(progress.games['game-count']?.levels ?? {}).sort()).toEqual([
      'level-1',
      'level-2',
    ]);
    expect([...progress.completedSessionIds].sort()).toEqual([
      'slot0:adventure:adventure-a:stage:stage-1',
      'slot0:adventure:adventure-a:stage:stage-2',
    ]);
  });

  it('shows an empty state for a story that does not exist in the pack', async () => {
    mockParams = { adventureId: 'adventure-nope' };
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });

    await render(<AdventureRoute />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Adventure not available')).toBeTruthy();
  });
});
