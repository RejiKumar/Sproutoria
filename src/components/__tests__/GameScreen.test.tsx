import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { GameScreen } from '@/components/GameScreen';
import { ReduceMotionContext } from '@/motion/reduce-motion';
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

const completedSession = (extra: Record<string, unknown> = {}) =>
  ({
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
    ...extra,
  }) as unknown as PlaySession;

function ReduceOnly({ children }: PropsWithChildren) {
  return <ReduceMotionContext.Provider value={true}>{children}</ReduceMotionContext.Provider>;
}

describe('GameScreen answer feedback', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows the correct-answer feedback banner', async () => {
    await render(
      <GameScreen
        session={activeSession}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('shows the incorrect-answer feedback banner', async () => {
    await render(
      <GameScreen
        session={activeSession}
        {...pendingProps}
        feedback={{ correct: false, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Not quite — keep going!')).toBeTruthy();
  });

  it('shows no feedback before an answer is graded', async () => {
    await render(<GameScreen session={activeSession} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.queryByText('Nice one!')).toBeNull();
    expect(screen.queryByText('Not quite — keep going!')).toBeNull();
  });

  it('keeps the feedback static under reduce motion', async () => {
    await render(
      <ReduceOnly>
        <GameScreen
          session={activeSession}
          {...pendingProps}
          feedback={{ correct: true, questionId: 'q1' }}
        />
      </ReduceOnly>,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });
});

describe('GameScreen celebration', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows the celebration overlay when rewards were earned', async () => {
    const session = completedSession({
      rewarded: [{ id: 'reward-1', kind: 'badge', name: 'Sticker' }],
    });
    await render(<GameScreen session={session} {...pendingProps} />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Hooray, Counting!')).toBeTruthy();
    expect(screen.getByTestId('celebration-rewards')).toBeTruthy();
    expect(screen.getByTestId('confetti-burst')).toBeTruthy();
  });

  it('dismisses to the resting completion card and does not reopen for the same session', async () => {
    const session = completedSession({
      rewarded: [{ id: 'reward-1', kind: 'badge', name: 'Sticker' }],
    });
    const { rerender } = await render(<GameScreen session={session} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    const user = userEvent.setup();
    await user.press(screen.getByText('Nice!'));
    expect(screen.queryByTestId('celebration-overlay')).toBeNull();
    expect(screen.getByText('You finished Counting!')).toBeTruthy();

    await rerender(<GameScreen session={session} {...pendingProps} />);
    expect(screen.queryByTestId('celebration-overlay')).toBeNull();
  });

  it('retriggers the celebration for a different completed session', async () => {
    const first = completedSession({ rewarded: [{ id: 'r1', kind: 'badge', name: 'Sticker' }] });
    const { rerender } = await render(<GameScreen session={first} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    const user = userEvent.setup();
    await user.press(screen.getByText('Nice!'));
    const second = completedSession({
      id: 'session-2',
      rewarded: [{ id: 'r2', kind: 'badge', name: 'Buddy' }],
    });
    await rerender(<GameScreen session={second} {...pendingProps} />);
    expect(screen.getByText('Hooray, Counting!')).toBeTruthy();
    expect(screen.getByText('You earned: Buddy')).toBeTruthy();
  });

  it('keeps a static completion summary under reduce motion', async () => {
    const session = completedSession({
      rewarded: [{ id: 'reward-1', kind: 'badge', name: 'Sticker' }],
    });
    await render(
      <ReduceOnly>
        <GameScreen session={session} {...pendingProps} />
      </ReduceOnly>,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.queryByTestId('celebration-overlay')).toBeNull();
    expect(screen.queryByTestId('confetti-burst')).toBeNull();
    expect(screen.getByText('You finished Counting!')).toBeTruthy();
    expect(screen.getByText('Score: 100')).toBeTruthy();
    expect(screen.getByText('Accuracy: 100%')).toBeTruthy();
  });
});
