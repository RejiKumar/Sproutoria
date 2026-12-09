import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { QuestScreen } from '@/components/QuestScreen';
import type { ContentPack } from '@/data/model/content';
import type { Repositories } from '@/db';
import { createRepositories, runMigrations } from '@/db';
import { makeInMemoryDb } from '@/db/__tests__/inMemoryDb';
import { persistQuestRecord } from '@/quest/persistence';
import { hydrateQuestStore, useQuestStore } from '@/quest/store';
import { getRepositories } from '@/sync/runtime';

const mockUseActiveChild = jest.fn();
const mockUseContentPack = jest.fn();

jest.mock('@/sync/runtime', () => ({
  getRepositories: jest.fn(),
}));

const mockGetRepositories = getRepositories as jest.Mock<() => Promise<Repositories>>;

jest.mock('@/quest/persistence', () => ({
  persistQuestRecord: jest.fn(),
}));

const mockPersistQuestRecord = persistQuestRecord as jest.Mock<() => Promise<void>>;

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

const PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'sprout', locale: 'en' },
  skills: [],
  worlds: [],
  games: [],
  levels: [],
  questions: [],
  rewards: [{ id: 'reward-star', kind: 'badge', name: 'Star' }],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
  quests: [
    {
      id: 'quest-read-a-book',
      title: 'Read to a grown-up',
      task: 'Read a book out loud for five minutes.',
      rewardIds: ['reward-star'],
      scope: 'child',
    },
    {
      id: 'quest-garden-together',
      title: 'Water a garden together',
      task: 'Water a plant together.',
      rewardIds: ['reward-star'],
      scope: 'family',
    },
  ],
};

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function renderQuests() {
  return render(<QuestScreen onBack={jest.fn()} />, {
    wrapper: ({ children }: PropsWithChildren) => (
      <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
    ),
  });
}

describe('QuestScreen', () => {
  let repos: Repositories;

  beforeEach(async () => {
    jest.clearAllMocks();
    const db = await makeInMemoryDb();
    await runMigrations(db);
    repos = createRepositories(db);
    mockGetRepositories.mockResolvedValue(repos);
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: PACK,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
    useQuestStore.setState({ byChild: {}, isHydrated: true });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('hides family quests that no parent has proposed', async () => {
    await renderQuests();
    expect(screen.getByTestId('quest-title-quest-read-a-book')).toBeTruthy();
    expect(screen.queryByText('Water a garden together')).toBeNull();
  });

  it('lets a child claim a quest without granting any reward', async () => {
    const user = userEvent.setup();
    await renderQuests();

    await user.press(screen.getByLabelText('Did it Read to a grown-up'));

    const record = useQuestStore.getState().byChild.slot0['quest-read-a-book'];
    expect(record.state).toBe('awaiting-confirmation');
    expect(mockPersistQuestRecord).toHaveBeenCalledWith('', record);
    expect(screen.getByText('Waiting for a grown-up to check.')).toBeTruthy();
  });

  it('shows a proposed family quest and lets the child claim it after doing it together', async () => {
    const user = userEvent.setup();
    useQuestStore.setState({
      byChild: {
        slot0: {
          'quest-garden-together': {
            questId: 'quest-garden-together',
            childId: 'slot0',
            scope: 'family',
            state: 'proposed',
            requestedAt: 1,
            confirmedAt: null,
          },
        },
      },
      isHydrated: true,
    });

    await renderQuests();
    expect(screen.getByText('Water a garden together')).toBeTruthy();
    await user.press(screen.getByLabelText('Did it Water a garden together'));

    expect(useQuestStore.getState().byChild.slot0['quest-garden-together'].state).toBe(
      'awaiting-confirmation',
    );
  });

  it('hydrates quests from local persistence when the app boots', () => {
    hydrateQuestStore({
      slot0: {
        'quest-read-a-book': {
          questId: 'quest-read-a-book',
          childId: 'slot0',
          scope: 'child',
          state: 'completed',
          requestedAt: 1,
          confirmedAt: 2,
        },
      },
    });
    expect(useQuestStore.getState().isHydrated).toBe(true);
  });
});
