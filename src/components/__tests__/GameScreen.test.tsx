import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { GameScreen } from '@/components/GameScreen';
import type { PlaySession } from '@/game/types';

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

const pendingProps = {
  pending: false,
  error: null,
  onRetry: jest.fn(),
  onSubmitAnswer: jest.fn(),
  onDone: jest.fn(),
};

const activeSession = {
  id: 'session-1',
  gameId: 'game-1',
  gameName: 'Counting',
  levelId: 'level-1',
  levelOrder: 1,
  state: 'active',
  questions: [
    {
      id: 'q1',
      gameId: 'game-1',
      order: 1,
      kind: 'pick-one',
      prompt: 'Pick one',
      options: ['apple', 'banana'],
    },
  ],
  currentIndex: 0,
  attempts: [],
  startedAt: 0,
  questionStartedAt: 0,
  limitSeconds: 30,
  score: 0,
  accuracy: 0,
  rewarded: [],
} as unknown as PlaySession;

describe('GameScreen', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state while preparing', async () => {
    await render(<GameScreen session={null} {...pendingProps} pending />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByText('Preparing game…')).toBeTruthy();
  });

  it('shows an error state with retry', async () => {
    await render(<GameScreen session={null} {...pendingProps} error={new Error('boom')} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    fireEvent.press(screen.getByText('Retry'));
    expect(pendingProps.onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state when no game was found', async () => {
    await render(<GameScreen session={null} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByText('Game not available')).toBeTruthy();
  });

  it('renders the current question and submits a pick-one answer', async () => {
    const onSubmitAnswer = jest.fn();
    await render(
      <GameScreen session={activeSession} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
      {
        wrapper: SafeAreaWrapper,
      },
    );
    expect(screen.getByText('Pick one')).toBeTruthy();
    fireEvent.press(screen.getByText('apple'));
    expect(onSubmitAnswer).toHaveBeenCalledWith('apple');
  });

  it('summarizes a completed session without rewarding when none declared', async () => {
    const done = jest.fn();
    const completed = {
      ...activeSession,
      state: 'complete',
      attempts: [
        {
          question: activeSession.questions[0],
          submittedAt: 1,
          submittedAnswer: 'apple',
          evaluation: { correct: true },
          overtime: false,
        },
      ],
      currentIndex: 1,
      score: 100,
      accuracy: 1,
      rewarded: [],
    } as unknown as PlaySession;
    await render(<GameScreen session={completed} {...pendingProps} onDone={done} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByText('You finished Counting!')).toBeTruthy();
    expect(screen.getByText('Score: 100')).toBeTruthy();
    fireEvent.press(screen.getByText('Play again'));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('resets option state when the session advances to the next question', async () => {
    const onSubmitAnswer = jest.fn();
    const firstQuestion = {
      id: 'qa',
      gameId: 'game-1',
      order: 1,
      kind: 'pick-many',
      prompt: 'Pick many A',
      options: ['x', 'y'],
    };
    const secondQuestion = {
      id: 'qb',
      gameId: 'game-1',
      order: 2,
      kind: 'pick-many',
      prompt: 'Pick many B',
      options: ['p', 'q'],
    };
    const firstSession = {
      ...activeSession,
      questions: [firstQuestion],
    } as unknown as PlaySession;
    const { rerender } = await render(
      <GameScreen session={firstSession} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
      { wrapper: SafeAreaWrapper },
    );
    const user = userEvent.setup();
    await user.press(screen.getByText('x'));
    await user.press(screen.getByText('Submit'));
    expect(onSubmitAnswer).toHaveBeenCalledWith(['x']);

    const secondSession = {
      ...activeSession,
      id: 'session-2',
      currentIndex: 1,
      questions: [firstQuestion, secondQuestion],
    } as unknown as PlaySession;
    await rerender(
      <GameScreen session={secondSession} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
    );
    expect(screen.getByText('Pick many B')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('Submit')).toBeDisabled());
  });
});
