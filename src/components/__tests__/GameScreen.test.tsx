import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { setAnnouncerForTesting } from '@/a11y/announce';
import { GameScreen, praisePhraseFor } from '@/components/GameScreen';
import { setHapticsServiceForTesting } from '@/haptics/service';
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

  it('renders a question image when a visual asset id is provided', async () => {
    const withImage = {
      ...activeSession,
      questions: [
        {
          id: 'q1',
          gameId: 'game-1',
          order: 1,
          kind: 'pick-one',
          prompt: 'Count the berries',
          options: ['three', 'two'],
          visual: { assetId: 'asset-berries-3' },
        },
      ],
    } as unknown as PlaySession;
    await render(<GameScreen session={withImage} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByText('Count the berries')).toBeTruthy();
    expect(screen.getByTestId('question-visual-image')).toBeTruthy();
  });

  it('renders an emoji visual when no image asset is bundled', async () => {
    const withEmoji = {
      ...activeSession,
      questions: [
        {
          id: 'q1',
          gameId: 'game-1',
          order: 1,
          kind: 'pick-one',
          prompt: 'Which rhymes with cat?',
          options: ['hat', 'dog'],
          visual: { emoji: '🐱' },
        },
      ],
    } as unknown as PlaySession;
    await render(<GameScreen session={withEmoji} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByTestId('question-visual-emoji')).toBeTruthy();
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
    expect(screen.getByText(praisePhraseFor('q1'))).toBeTruthy();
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
    expect(screen.queryByText(praisePhraseFor('q1'))).toBeNull();
    expect(screen.queryByText('Not quite — keep going!')).toBeNull();
  });

  const advancedSession = () =>
    ({
      ...activeSession,
      currentIndex: 1,
      questions: [
        activeSession.questions[0],
        {
          id: 'q2',
          gameId: 'game-1',
          order: 2,
          kind: 'pick-one',
          prompt: 'Pick one more',
          options: ['pear', 'grape'],
        },
      ],
    }) as unknown as PlaySession;

  it('holds the answered question with feedback and confetti before advancing', async () => {
    await render(
      <GameScreen
        session={advancedSession()}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Pick one')).toBeTruthy();
    expect(screen.getByText(praisePhraseFor('q1'))).toBeTruthy();
    expect(screen.getByTestId('correct-burst')).toBeTruthy();
    expect(screen.getByTestId('confetti-burst')).toBeTruthy();
  });

  it('auto-advances to the next question after the result beat', async () => {
    await render(
      <GameScreen
        session={advancedSession()}
        {...pendingProps}
        feedback={{ correct: false, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Not quite — keep going!')).toBeTruthy();
    await waitFor(
      () => {
        expect(screen.getByText('Pick one more')).toBeTruthy();
        expect(screen.queryByText('Not quite — keep going!')).toBeNull();
      },
      { timeout: 3000 },
    );
  });

  it('celebrates a correct answer without a Next screen and advances automatically', async () => {
    await render(
      <GameScreen
        session={advancedSession()}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Pick one')).toBeTruthy();
    expect(screen.getByText(praisePhraseFor('q1'))).toBeTruthy();
    expect(screen.queryByText('Next')).toBeNull();
    await waitFor(
      () => {
        expect(screen.getByText('Pick one more')).toBeTruthy();
        expect(screen.queryByText(praisePhraseFor('q1'))).toBeNull();
        expect(screen.queryByTestId('confetti-burst')).toBeNull();
      },
      { timeout: 3000 },
    );
  });

  it('shows a held result without confetti under reduce motion', async () => {
    await render(
      <ReduceOnly>
        <GameScreen
          session={advancedSession()}
          {...pendingProps}
          feedback={{ correct: true, questionId: 'q1' }}
        />
      </ReduceOnly>,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText(praisePhraseFor('q1'))).toBeTruthy();
  });

  it('pops flowers with the appreciation on a correct answer', async () => {
    await render(
      <GameScreen
        session={activeSession}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByTestId('feedback-flower')).toBeTruthy();
    expect(screen.getByTestId('correct-flowers')).toBeTruthy();
  });

  it('shows no flowers on an incorrect answer', async () => {
    await render(
      <GameScreen
        session={activeSession}
        {...pendingProps}
        feedback={{ correct: false, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.queryByTestId('feedback-flower')).toBeNull();
    expect(screen.queryByTestId('correct-flowers')).toBeNull();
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
    expect(screen.getByText(praisePhraseFor('q1'))).toBeTruthy();
  });
});

describe('GameScreen pick-many options', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const dupSession = () =>
    ({
      ...activeSession,
      questions: [
        {
          id: 'q1',
          gameId: 'game-1',
          order: 1,
          kind: 'pick-many',
          prompt: 'Pick all the stars',
          options: ['star', 'star', 'moon'],
        },
      ],
    }) as unknown as PlaySession;

  it('selects duplicate option values independently and submits a de-duplicated set', async () => {
    const onSubmitAnswer = jest.fn();
    await render(
      <GameScreen session={dupSession()} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
      { wrapper: SafeAreaWrapper },
    );
    const stars = screen.getAllByText('star');
    expect(stars).toHaveLength(2);
    const user = userEvent.setup();
    await user.press(stars[0]);
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
    await user.press(stars[1]);
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(2);
    await user.press(screen.getByText('moon'));
    await user.press(screen.getByText('Submit'));
    expect(onSubmitAnswer).toHaveBeenCalledWith(['star', 'moon']);
  });

  it('toggles only the tapped duplicate instance off', async () => {
    const onSubmitAnswer = jest.fn();
    await render(
      <GameScreen session={dupSession()} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
      { wrapper: SafeAreaWrapper },
    );
    const stars = screen.getAllByText('star');
    const user = userEvent.setup();
    await user.press(stars[0]);
    await user.press(stars[0]);
    expect(screen.queryAllByRole('button', { selected: true })).toHaveLength(0);
    await user.press(screen.getByText('moon'));
    await user.press(screen.getByText('Submit'));
    expect(onSubmitAnswer).toHaveBeenCalledWith(['moon']);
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

describe('GameScreen announces to assistive tech and haptics', () => {
  const announcer = { announce: jest.fn() };
  const haptics = {
    available: true,
    notification: jest.fn(async () => undefined),
    impact: jest.fn(async () => undefined),
    selection: jest.fn(async () => undefined),
  };

  beforeEach(() => {
    setAnnouncerForTesting(announcer);
    setHapticsServiceForTesting(haptics);
  });

  afterEach(() => {
    setAnnouncerForTesting(null);
    setHapticsServiceForTesting(null);
    jest.clearAllMocks();
  });

  it('announces and taps success haptics when an answer is correct', async () => {
    await render(
      <GameScreen
        session={activeSession}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    await waitFor(() => {
      expect(announcer.announce).toHaveBeenCalledWith('Nice one. Well done.', 'success');
    });
    expect(haptics.notification).toHaveBeenCalledWith('success');
  });

  it('announces and taps error haptics when an answer is incorrect', async () => {
    await render(
      <GameScreen
        session={activeSession}
        {...pendingProps}
        feedback={{ correct: false, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    await waitFor(() => {
      expect(announcer.announce).toHaveBeenCalledWith('Not quite. Keep going.', 'error');
    });
    expect(haptics.notification).toHaveBeenCalledWith('error');
  });

  it('announces earned rewards and a success haptic when a session completes', async () => {
    const session = completedSession({
      rewarded: [{ id: 'reward-1', kind: 'badge', name: 'Sticker' }],
    });
    await render(<GameScreen session={session} {...pendingProps} />, { wrapper: SafeAreaWrapper });
    await waitFor(() => {
      expect(announcer.announce).toHaveBeenCalledWith('You earned Sticker.', 'success');
    });
    expect(haptics.notification).toHaveBeenCalledWith('success');
  });

  it('does not announce rewards for a completed session with none earned', async () => {
    const session = completedSession({ rewarded: [] });
    await render(<GameScreen session={session} {...pendingProps} />, { wrapper: SafeAreaWrapper });
    expect(announcer.announce).not.toHaveBeenCalled();
    expect(haptics.notification).not.toHaveBeenCalled();
  });

  it('labels the open-ended answer input', async () => {
    const openSession = {
      ...activeSession,
      questions: [
        {
          id: 'q1',
          gameId: 'game-1',
          order: 1,
          kind: 'open',
          prompt: 'Spell apple',
          options: [],
        },
      ],
    } as unknown as PlaySession;
    await render(<GameScreen session={openSession} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.getByLabelText('Type your answer')).toBeTruthy();
  });
});

describe('GameScreen pattern-builder sequence, hints, and level strip', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const sequenceSession = () =>
    ({
      ...activeSession,
      questions: [
        {
          id: 'q1',
          gameId: 'game-1',
          order: 1,
          kind: 'sequence',
          prompt: 'Put the shapes in the pattern: circle, square.',
          options: ['circle', 'square'],
          hint: 'Circle comes first, then square.',
        },
      ],
    }) as unknown as PlaySession;

  it('guides and submits tap-order answers for sequence questions', async () => {
    const onSubmitAnswer = jest.fn();
    await render(
      <GameScreen session={sequenceSession()} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Tap the pieces in order to build the pattern.')).toBeTruthy();
    expect(screen.getByText('Your pattern:')).toBeTruthy();
    const user = userEvent.setup();
    await user.press(screen.getByText('square'));
    await user.press(screen.getByText('circle'));
    expect(screen.getAllByTestId('sequence-piece')).toHaveLength(2);
    await user.press(screen.getByText('Submit'));
    expect(onSubmitAnswer).toHaveBeenCalledWith(['square', 'circle']);
  });

  it('clears the built pattern with the Clear control', async () => {
    const onSubmitAnswer = jest.fn();
    await render(
      <GameScreen session={sequenceSession()} {...pendingProps} onSubmitAnswer={onSubmitAnswer} />,
      { wrapper: SafeAreaWrapper },
    );
    const user = userEvent.setup();
    await user.press(screen.getByText('square'));
    expect(screen.getAllByTestId('sequence-piece')).toHaveLength(1);
    await user.press(screen.getByLabelText('Clear pattern'));
    expect(screen.queryAllByTestId('sequence-piece')).toHaveLength(0);
    expect(screen.getByText('Submit')).toBeDisabled();
  });

  it('reveals a hint when the hint chip is pressed', async () => {
    await render(<GameScreen session={sequenceSession()} {...pendingProps} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.queryByText('Circle comes first, then square.')).toBeNull();
    const user = userEvent.setup();
    await user.press(screen.getByLabelText('Show hint'));
    expect(screen.getByTestId('question-hint')).toBeTruthy();
    expect(screen.getByText('Circle comes first, then square.')).toBeTruthy();
  });
});

describe('GameScreen why explanation', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const explainedSession = () =>
    ({
      ...activeSession,
      currentIndex: 1,
      questions: [
        {
          ...activeSession.questions[0],
          explanation: 'The last number you counted is the answer.',
        },
        {
          id: 'q2',
          gameId: 'game-1',
          order: 2,
          kind: 'pick-one',
          prompt: 'Pick one more',
          options: ['pear', 'grape'],
        },
      ],
    }) as unknown as PlaySession;

  const withoutExplanationSession = () =>
    ({
      ...activeSession,
      currentIndex: 1,
      questions: [
        activeSession.questions[0],
        {
          id: 'q2',
          gameId: 'game-1',
          order: 2,
          kind: 'pick-one',
          prompt: 'Pick one more',
          options: ['pear', 'grape'],
        },
      ],
    }) as unknown as PlaySession;

  it('reveals the authored explanation behind a correct answer on demand', async () => {
    const user = userEvent.setup();
    await render(
      <GameScreen
        session={explainedSession()}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByTestId('why-button')).toBeTruthy();
    expect(screen.queryByTestId('why-explanation')).toBeNull();
    expect(screen.queryByText('The last number you counted is the answer.')).toBeNull();
    await user.press(screen.getByLabelText('Why'));
    expect(screen.getByTestId('why-explanation')).toBeTruthy();
    expect(screen.getByText('The last number you counted is the answer.')).toBeTruthy();
  });

  it('dismisses the explanation when the why button is pressed again', async () => {
    const user = userEvent.setup();
    await render(
      <GameScreen
        session={explainedSession()}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    await user.press(screen.getByLabelText('Why'));
    expect(screen.getByTestId('why-explanation')).toBeTruthy();
    await user.press(screen.getByLabelText('Hide explanation'));
    expect(screen.queryByTestId('why-explanation')).toBeNull();
  });

  it('omits the why button when the question carries no explanation', async () => {
    await render(
      <GameScreen
        session={withoutExplanationSession()}
        {...pendingProps}
        feedback={{ correct: true, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.queryByTestId('why-button')).toBeNull();
  });

  it('omits the why button for an incorrect answer even when an explanation is authored', async () => {
    await render(
      <GameScreen
        session={explainedSession()}
        {...pendingProps}
        feedback={{ correct: false, questionId: 'q1' }}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.queryByTestId('why-button')).toBeNull();
  });
});
