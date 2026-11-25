import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import ReviewRoute from '../../../app/review';
import { useReviewStore } from '@/review';
import { dayKey } from '@/streak';
import { usePlaySessionStore } from '@/state/playSessionStore';

const mockUseContentPack = jest.fn();

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));
jest.mock('@/data', () => ({ useContentPack: () => mockUseContentPack() }));
jest.mock('@/parents', () => ({
  useActiveChild: () => ({ activeChildId: 'slot0', profile: null }),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };
function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

const pack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'g', kind: 'monster-count', name: 'G', skillIds: [] }],
  levels: [],
  questions: [
    { id: 'q1', gameId: 'g', order: 1, kind: 'pick-one', prompt: 'Review me', options: ['a', 'b'] },
  ],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

describe('ReviewRoute', () => {
  beforeEach(() => {
    usePlaySessionStore.setState({ session: null, lastResult: null });
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
      data: pack,
    });
  });

  it('plays the due question and reschedules it from the answer', async () => {
    const yesterday = dayKey(new Date(Date.now() - 86_400_000));
    useReviewStore.setState({ byChild: { slot0: { q1: { box: 3, dueDay: yesterday } } } });
    await render(<ReviewRoute />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Review me')).toBeTruthy();
    // options[0] is the correct answer by the content contract; wrong answer is whichever is 'b'.
    await fireEvent.press(screen.getByLabelText('b'));
    expect(useReviewStore.getState().byChild.slot0.q1.box).toBe(1);
  });
});
