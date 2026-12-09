import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import { applySessionOutcome } from '@/progression/rules';
import { emptyProgression } from '@/progression/types';
import { buildPack } from '@/progression/__tests__/fixtures';
import {
  childSummary,
  gamesCompleted,
  recommendationsFor,
  skillsPracticed,
  weeklyActivity,
  worldProgressFor,
} from '@/dashboard';
import type { SessionOutcome } from '@/progression/types';

/** Each default call is a distinct play session. */
let outcomeCounter = 0;

function outcome(partial: Partial<SessionOutcome>): SessionOutcome {
  outcomeCounter += 1;
  return {
    gameId: 'game-count',
    levelId: 'count-level-1',
    levelOrder: 1,
    score: 300,
    accuracy: 1,
    correct: 3,
    total: 3,
    rewardedIds: ['reward-a'],
    completedAt: Date.UTC(2026, 8, 23, 12),
    sessionId: `dashboard-session-${outcomeCounter}`,
    ...partial,
  };
}

describe('childSummary', () => {
  const pack = buildPack();
  const identity = {
    childId: 'slot0',
    nickname: 'Mia',
    avatarId: 'sprout-flower',
    ageBand: 'early',
  };

  it('summarizes totals, plays, sessions, skills, games, and recent sessions newest first', () => {
    let progress = applySessionOutcome(
      emptyProgression(),
      outcome({ completedAt: Date.UTC(2026, 8, 23, 9) }),
      pack,
    );
    progress = applySessionOutcome(
      progress,
      outcome({ completedAt: Date.UTC(2026, 8, 24, 9) }),
      pack,
    );

    const summary = childSummary(pack, identity, progress);
    expect(summary.totalXp).toBe(660);
    expect(summary.totalStars).toBe(6);
    expect(summary.sessions).toBe(2);
    expect(summary.plays).toBe(2);
    expect(summary.skills).toEqual([
      { skillId: 'skill-numeracy', name: 'Numeracy', plays: 2, accuracy: 1 },
    ]);
    expect(summary.games[0].plays).toBe(2);
    expect(summary.recentSessions.map((session) => session.completedAt)).toEqual([
      Date.UTC(2026, 8, 24, 9),
      Date.UTC(2026, 8, 23, 9),
    ]);
  });

  it('reports a zeroed summary for a child with no activity', () => {
    const summary = childSummary(pack, identity, emptyProgression());
    expect(summary.totalXp).toBe(0);
    expect(summary.sessions).toBe(0);
    expect(summary.plays).toBe(0);
    expect(summary.skills).toEqual([]);
    expect(summary.recentSessions).toEqual([]);
  });
});

describe('skillsPracticed and gamesCompleted', () => {
  const pack = buildPack();

  it('derives accuracy from correct/total and orders by plays desc', () => {
    let progress = applySessionOutcome(emptyProgression(), outcome({ correct: 3, total: 3 }), pack);
    progress = applySessionOutcome(
      progress,
      outcome({
        gameId: 'game-pattern',
        levelId: 'pattern-level-1',
        levelOrder: 1,
        correct: 1,
        total: 2,
      }),
      pack,
    );

    const skills = skillsPracticed(pack, progress);
    expect(skills).toEqual([
      { skillId: 'skill-numeracy', name: 'Numeracy', plays: 1, accuracy: 1 },
      { skillId: 'skill-logic', name: 'Logic', plays: 1, accuracy: 0.5 },
    ]);

    const games = gamesCompleted(pack, progress);
    const counting = games.find((game) => game.gameId === 'game-count');
    expect(counting).toMatchObject({
      name: 'Counting',
      plays: 1,
      bestStars: 3,
      completedLevels: 1,
      totalLevels: 2,
      xpEarned: 330,
    });
    expect(games.find((game) => game.gameId === 'game-pattern')).toMatchObject({
      plays: 1,
      completedLevels: 1,
    });
  });

  it('keeps best stars across repeats and reports zero for untouched games', () => {
    let progress = applySessionOutcome(emptyProgression(), outcome({}), pack);
    progress = applySessionOutcome(
      progress,
      outcome({ score: 100, accuracy: 0.33, correct: 1, total: 3, rewardedIds: [] }),
      pack,
    );
    const games = gamesCompleted(pack, progress);
    const counting = games.find((game) => game.gameId === 'game-count');
    expect(counting).toMatchObject({ plays: 2, bestStars: 3, completedLevels: 1 });
    expect(games.find((game) => game.gameId === 'game-pattern')).toMatchObject({
      plays: 0,
      bestStars: 0,
      completedLevels: 0,
    });
  });
});

describe('weeklyActivity', () => {
  const pack = buildPack();

  it('buckets the trailing seven days from the session log and excludes older sessions', () => {
    let progress = emptyProgression();
    progress = applySessionOutcome(
      progress,
      outcome({ completedAt: Date.UTC(2026, 8, 24, 9) }),
      pack,
    );
    progress = applySessionOutcome(
      progress,
      outcome({ completedAt: Date.UTC(2026, 8, 23, 9) }),
      pack,
    );
    progress = applySessionOutcome(
      progress,
      outcome({ completedAt: Date.UTC(2026, 8, 23, 18) }),
      pack,
    );
    progress = applySessionOutcome(
      progress,
      outcome({ completedAt: Date.UTC(2026, 8, 10, 9) }),
      pack,
    );

    const weekly = weeklyActivity(progress, Date.UTC(2026, 8, 24, 12));
    expect(weekly.days).toHaveLength(7);
    expect(weekly.days[0]).toMatchObject({ sessions: 1 });
    expect(weekly.days[1]).toMatchObject({ sessions: 2 });
    expect(weekly.peakSessions).toBe(2);
    expect(weekly.days.reduce((total, day) => total + day.sessions, 0)).toBe(3);
  });
});

describe('recommendationsFor', () => {
  const pack = buildPack();

  it('suggests the first never-played game and never recommends levels for unplayed games', () => {
    const recommendations = recommendationsFor(pack, emptyProgression());
    expect(recommendations).toEqual([
      { key: 'try-game-count', title: 'Try Counting', detail: "Counting hasn't been played yet." },
    ]);
  });

  it('points to the least-practiced skill and the next incomplete level', () => {
    let progress = applySessionOutcome(emptyProgression(), outcome({}), pack);
    progress = applySessionOutcome(progress, outcome({}), pack);
    progress = applySessionOutcome(
      progress,
      outcome({
        gameId: 'game-pattern',
        levelId: 'pattern-level-1',
        levelOrder: 1,
        rewardedIds: [],
      }),
      pack,
    );
    const recommendations = recommendationsFor(pack, progress);
    const recs = recommendations.map((rec) => rec.key);
    expect(recs).toContain('practice-skill-logic');
    expect(recs).toContain('next-game-count');
    expect(recs.length).toBeLessThanOrEqual(3);
  });

  it('caps and deduplicates to at most three stable recommendations', () => {
    const manyGames: ContentPack = {
      ...buildPack(),
      games: [
        { id: 'game-a', kind: 'monster-count', name: 'A', skillIds: ['skill-numeracy'] },
        { id: 'game-b', kind: 'monster-count', name: 'B', skillIds: ['skill-numeracy'] },
        { id: 'game-c', kind: 'monster-count', name: 'C', skillIds: ['skill-numeracy'] },
      ],
      levels: [
        { id: 'a1', gameId: 'game-a', order: 1, questionIds: [] },
        { id: 'a2', gameId: 'game-a', order: 2, questionIds: [] },
        { id: 'b1', gameId: 'game-b', order: 1, questionIds: [] },
        { id: 'b2', gameId: 'game-b', order: 2, questionIds: [] },
        { id: 'c1', gameId: 'game-c', order: 1, questionIds: [] },
        { id: 'c2', gameId: 'game-c', order: 2, questionIds: [] },
      ],
    };
    let progress = emptyProgression();
    progress = applySessionOutcome(
      progress,
      outcome({ gameId: 'game-a', levelId: 'a1', levelOrder: 1 }),
      manyGames,
    );
    progress = applySessionOutcome(
      progress,
      outcome({ gameId: 'game-b', levelId: 'b1', levelOrder: 1 }),
      manyGames,
    );
    progress = applySessionOutcome(
      progress,
      outcome({ gameId: 'game-c', levelId: 'c1', levelOrder: 1 }),
      manyGames,
    );
    const recommendations = recommendationsFor(manyGames, progress);
    expect(recommendations).toHaveLength(3);
    expect(new Set(recommendations.map((rec) => rec.key)).size).toBe(3);
  });

  it('returns a satisfied (empty) list once everything is played, practiced, and completed', () => {
    let progress = emptyProgression();
    progress = applySessionOutcome(
      progress,
      outcome({ completedAt: Date.UTC(2026, 8, 23, 9) }),
      pack,
    );
    progress = applySessionOutcome(
      progress,
      outcome({
        gameId: 'game-count',
        levelId: 'count-level-2',
        levelOrder: 2,
        correct: 3,
        total: 3,
        rewardedIds: [],
        completedAt: Date.UTC(2026, 8, 24, 9),
      }),
      pack,
    );
    progress = applySessionOutcome(
      progress,
      outcome({
        gameId: 'game-pattern',
        levelId: 'pattern-level-1',
        levelOrder: 1,
        correct: 3,
        total: 3,
        rewardedIds: [],
        completedAt: Date.UTC(2026, 8, 24, 10),
      }),
      pack,
    );
    expect(recommendationsFor(pack, progress)).toEqual([]);
  });
});

describe('worldProgressFor', () => {
  const pack = buildPack();

  it('reports placed vs total items per world and collected rewards pack-wide', () => {
    const withWorld: ContentPack = {
      ...pack,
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
    const progress = applySessionOutcome(
      emptyProgression(),
      outcome({ rewardedIds: ['reward-a'] }),
      withWorld,
    );
    const world = worldProgressFor(withWorld, progress);
    expect(world.collectedRewards).toBe(1);
    expect(world.totalRewards).toBe(2);
    expect(world.worlds).toEqual([
      { worldId: 'world-meadow', worldName: 'Meadow', placedCount: 2, totalCount: 2 },
      { worldId: 'world-pond', worldName: 'Pond', placedCount: 1, totalCount: 1 },
    ]);
  });
});
