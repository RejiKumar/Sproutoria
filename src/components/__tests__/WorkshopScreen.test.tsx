import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { persistCreation } from '@/creation/persistence';
import { useCreationStore } from '@/creation/store';
import type { ContentPack } from '@/data/model/content';
import { emptyProgression } from '@/progression';
import { useProgressionStore } from '@/state/progressionStore';
import { WorkshopScreen } from '@/components/WorkshopScreen';

const mockUseActiveChild = jest.fn();
const mockUseContentPack = jest.fn();

jest.mock('@/creation/persistence', () => ({
  persistCreation: jest.fn(),
}));

const mockPersistCreation = persistCreation as jest.Mock<() => Promise<void>>;

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

const PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'counting island', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: [] }],
  levels: [{ id: 'level-1', gameId: 'game-count', order: 1, questionIds: ['q1'] }],
  questions: [],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function renderWorkshop() {
  return render(<WorkshopScreen />, {
    wrapper: ({ children }: PropsWithChildren) => (
      <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
    ),
  });
}

describe('Wonder Workshop', () => {
  beforeEach(() => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: PACK,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: { slot0: emptyProgression() },
    });
    useCreationStore.setState({ byChild: {}, isHydrated: true });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('asks for a child when none is active', async () => {
    mockUseActiveChild.mockReturnValue({ activeChildId: null });
    await renderWorkshop();
    expect(screen.getByText('No sprout yet')).toBeTruthy();
  });

  it('asks the child to play first when nothing is level-based to anchor to', async () => {
    await renderWorkshop();
    expect(screen.getByText('Play first')).toBeTruthy();
    expect(screen.queryByTestId('workshop-title')).toBeNull();
  });

  it('saves a child-authored creation anchored to a played level', async () => {
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: {
        slot0: {
          ...emptyProgression(),
          games: {
            'game-count': {
              plays: 1,
              xpEarned: 0,
              starsEarned: 0,
              levels: {
                'level-1': {
                  plays: 1,
                  bestScore: 10,
                  bestAccuracy: 1,
                  bestStars: 3,
                  lastCompletedAt: 1,
                },
              },
              lastPlayedAt: 1,
            },
          },
        },
      },
    });

    const user = userEvent.setup();
    await renderWorkshop();

    await user.press(screen.getByLabelText('Counting — level 1'));
    await user.type(screen.getByLabelText('Creation title'), 'The Lost Tunnel');
    await user.type(screen.getByLabelText('Creation words'), 'Once, a sprout found a tunnel.');

    const save = screen.getByLabelText('Save creation');
    await waitFor(() => expect(save.props.accessibilityState.disabled).toBe(false));
    await user.press(save);

    const created = useCreationStore.getState().byChild.slot0[0];
    expect(created).toMatchObject({
      childId: 'slot0',
      kind: 'story',
      packName: 'counting island',
      levelId: 'level-1',
      title: 'The Lost Tunnel',
      input: 'Once, a sprout found a tunnel.',
    });
    expect(mockPersistCreation).toHaveBeenCalledWith('', created);
  });
});
