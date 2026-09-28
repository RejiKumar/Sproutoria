import { describe, expect, it } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ParentDashboard } from '@/components/ParentDashboard';
import type { ChildIdentity } from '@/dashboard';
import type { ContentPack } from '@/data/model/content';
import { applySessionOutcome } from '@/progression/rules';
import { emptyProgression } from '@/progression/types';
import { buildPack } from '@/progression/__tests__/fixtures';

const now = Date.UTC(2026, 8, 24, 12);

function richPack(): ContentPack {
  return {
    ...buildPack(),
    worlds: [
      { id: 'world-meadow', name: 'Meadow' },
      { id: 'world-pond', name: 'Pond' },
    ],
    items: [
      {
        id: 'item-a',
        worldId: 'world-meadow',
        kind: 'feature',
        zone: 'meadow',
        name: 'Gate',
        unlockRewardId: 'reward-a',
      },
      {
        id: 'item-b',
        worldId: 'world-meadow',
        kind: 'feature',
        zone: 'meadow',
        name: 'Lamp',
        unlockRewardId: 'reward-a',
      },
      { id: 'item-c', worldId: 'world-pond', kind: 'feature', zone: 'pond', name: 'Stone' },
    ],
  };
}

const mia: ChildIdentity = {
  childId: 'slot0',
  nickname: 'Mia',
  avatarId: 'sprout-flower',
  ageBand: 'early',
};

const sam: ChildIdentity = {
  childId: 'slot1',
  nickname: 'Sam',
  avatarId: 'sprout-sun',
  ageBand: 'late',
};

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

describe('ParentDashboard', () => {
  it('renders a per-child dashboard with activity, skills, games, trends, and world progress', async () => {
    const pack = richPack();
    const progress = applySessionOutcome(
      emptyProgression(),
      {
        gameId: 'game-count',
        levelId: 'count-level-1',
        levelOrder: 1,
        score: 300,
        accuracy: 1,
        correct: 3,
        total: 3,
        rewardedIds: ['reward-a'],
        sessionId: 'session-test',
        completedAt: now,
      },
      pack,
    );

    await render(
      <ParentDashboard
        profiles={[mia]}
        progressByChild={{ slot0: progress }}
        pack={pack}
        now={now}
      />,
      { wrapper: SafeAreaWrapper },
    );

    expect(screen.getByText('Mia')).toBeTruthy();
    expect(screen.getByText('Flower · early age band')).toBeTruthy();
    expect(screen.getByText('1 sessions · 1 plays')).toBeTruthy();
    expect(screen.getByText('330 XP · 3 stars')).toBeTruthy();
    expect(screen.getByText('Counting — 3 stars · 330 XP')).toBeTruthy();
    expect(screen.getByText('Numeracy — 1 plays · 100%')).toBeTruthy();
    expect(screen.getByText('Counting — 1 plays · best 3 stars · 1 of 2 levels')).toBeTruthy();
    expect(screen.getByText('Meadow — 2 of 2 items placed')).toBeTruthy();
    expect(screen.getByText('Pond — 1 of 1 items placed')).toBeTruthy();
    expect(screen.getByText('collected 1 of 2 rewards')).toBeTruthy();
    expect(screen.getAllByText('Trends').length).toBeGreaterThan(0);
  });

  it('shows an explicit no-activity state for a child who has not played', async () => {
    await render(
      <ParentDashboard profiles={[sam]} progressByChild={{}} pack={richPack()} now={now} />,
      { wrapper: SafeAreaWrapper },
    );

    expect(screen.getByText('No activity yet.')).toBeTruthy();
    expect(screen.getByText('No skills practiced yet.')).toBeTruthy();
    expect(screen.getByText('0 sessions · 0 plays')).toBeTruthy();
  });

  it('shows a no-children state instead of empty cards', async () => {
    await render(
      <ParentDashboard profiles={[]} progressByChild={{}} pack={richPack()} now={now} />,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('No child profiles yet.')).toBeTruthy();
  });

  it('shows a staying-strong message when everything is played, practiced, and complete', async () => {
    const pack = richPack();
    let progress = emptyProgression();
    progress = applySessionOutcome(
      progress,
      {
        gameId: 'game-count',
        levelId: 'count-level-1',
        levelOrder: 1,
        score: 300,
        accuracy: 1,
        correct: 3,
        total: 3,
        rewardedIds: ['reward-a'],
        sessionId: 'dashboard-session-1',
        completedAt: now,
      },
      pack,
    );
    progress = applySessionOutcome(
      progress,
      {
        gameId: 'game-count',
        levelId: 'count-level-2',
        levelOrder: 2,
        score: 300,
        accuracy: 1,
        correct: 3,
        total: 3,
        rewardedIds: [],
        sessionId: 'dashboard-session-2',
        completedAt: now,
      },
      pack,
    );
    progress = applySessionOutcome(
      progress,
      {
        gameId: 'game-pattern',
        levelId: 'pattern-level-1',
        levelOrder: 1,
        score: 300,
        accuracy: 1,
        correct: 3,
        total: 3,
        rewardedIds: [],
        sessionId: 'dashboard-session-3',
        completedAt: now,
      },
      pack,
    );

    await render(
      <ParentDashboard
        profiles={[mia]}
        progressByChild={{ slot0: progress }}
        pack={pack}
        now={now}
      />,
      { wrapper: SafeAreaWrapper },
    );
    expect(
      screen.getByText(
        'Staying strong — every game played, every skill practiced, every level complete.',
      ),
    ).toBeTruthy();
  });

  it('renders nothing while the content pack is still loading', async () => {
    await render(<ParentDashboard profiles={[mia]} progressByChild={{}} pack={null} now={now} />, {
      wrapper: SafeAreaWrapper,
    });
    expect(screen.queryByText('Mia')).toBeNull();
  });
});
