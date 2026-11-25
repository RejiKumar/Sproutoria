import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { setAudioServiceForTesting } from '@/audio';
import { GameScreen } from '@/components/GameScreen';
import type { PlaySession } from '@/game/types';
import { usePreReaderStore } from '@/prereader';

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

const session = {
  id: 's1',
  gameId: 'g1',
  gameName: 'Words',
  levelId: 'l1',
  levelOrder: 1,
  state: 'active',
  questions: [
    {
      id: 'q1',
      gameId: 'g1',
      order: 1,
      kind: 'pick-one',
      prompt: 'Which one?',
      options: ['dog', 'cat'],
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

describe('GameScreen pre-reader mode', () => {
  const audio = {
    playCue: jest.fn(async () => undefined),
    speak: jest.fn(async (_text: string) => undefined),
    stopSpeaking: jest.fn(async () => undefined),
  };
  const onSubmitAnswer = jest.fn();

  const renderScreen = () =>
    render(
      <GameScreen
        session={session}
        pending={false}
        error={null}
        onRetry={jest.fn()}
        onDone={jest.fn()}
        onSubmitAnswer={onSubmitAnswer}
      />,
      { wrapper: SafeAreaWrapper },
    );

  beforeEach(() => setAudioServiceForTesting(audio));
  afterEach(() => {
    setAudioServiceForTesting(null);
    usePreReaderStore.setState({ enabled: false });
    jest.clearAllMocks();
  });

  it('submits on the first tap when the mode is off', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('game-option-0'));
    expect(onSubmitAnswer).toHaveBeenCalledTimes(1);
  });

  it('speaks first, then submits on the second tap, when the mode is on', async () => {
    usePreReaderStore.setState({ enabled: true });
    await renderScreen();
    await fireEvent.press(screen.getByTestId('game-option-1'));
    expect(onSubmitAnswer).not.toHaveBeenCalled();
    const spoken = audio.speak.mock.calls.map((call) => call[0]);
    expect(spoken).toContain('Which one?');
    expect(spoken.length).toBeGreaterThanOrEqual(2);
    await fireEvent.press(screen.getByTestId('game-option-1'));
    expect(onSubmitAnswer).toHaveBeenCalledTimes(1);
  });

  it('shows a picture for known options', async () => {
    usePreReaderStore.setState({ enabled: true });
    await renderScreen();
    expect(screen.getByText('🐶', { includeHiddenElements: true })).toBeTruthy();
  });
});
