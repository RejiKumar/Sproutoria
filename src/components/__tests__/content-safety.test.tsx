import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { ContentSafetySummary } from '@/components/content-safety';

const mockUseContentPack = jest.fn();

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

function contents(games: unknown[]) {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
    skills: [],
    worlds: [],
    games,
    levels: [],
    questions: [],
    rewards: [],
    characters: [],
    items: [],
    achievements: [],
    assets: [],
  };
}

function packContent(data: unknown) {
  mockUseContentPack.mockReturnValue({
    isPending: false,
    isError: false,
    error: null,
    data,
    refetch: jest.fn(),
  });
}

describe('ContentSafetySummary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders nothing while the pack is loading', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: true,
      isError: false,
      error: null,
      data: null,
      refetch: jest.fn(),
    });
    await render(<ContentSafetySummary />);
    expect(screen.queryByText('Content safety')).toBeNull();
  });

  it('shows a passing summary for a clean pack', async () => {
    packContent(contents([{ id: 'g1', kind: 'monster-count', name: 'Counting', skillIds: [] }]));
    await render(<ContentSafetySummary />);
    expect(screen.getByText('Content safety')).toBeTruthy();
    expect(screen.getByText('Passed — no concerns found.')).toBeTruthy();
    expect(screen.queryByText('banned-term')).toBeNull();
  });

  it('shows findings with field paths for a dirty pack', async () => {
    packContent(
      contents([
        {
          id: 'g1',
          kind: 'monster-count',
          name: 'Battle https://evil.example',
          skillIds: [],
        },
      ]),
    );
    await render(<ContentSafetySummary />);
    expect(screen.getByText('1 finding to review.')).toBeTruthy();
    expect(screen.getByText('games.g1.name')).toBeTruthy();
    expect(screen.getByText('url')).toBeTruthy();
  });
});
