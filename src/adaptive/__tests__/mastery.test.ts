import { describe, expect, it } from '@jest/globals';

import { skillMastery } from '@/adaptive/mastery';
import { emptyProgression } from '@/progression/types';
import type { PrGameProgress } from '@/progression/types';

import { buildLearningPack } from './fixtures';

function progressFor(
  gameId: string,
  entries: Record<string, { plays?: number; accuracy?: number }>,
) {
  const levels: Record<string, PrGameProgress['levels'][string]> = {};
  for (const [levelId, value] of Object.entries(entries)) {
    const plays = value.plays ?? 0;
    levels[levelId] = {
      plays,
      bestScore: Math.round((value.accuracy ?? 0) * 100),
      bestAccuracy: value.accuracy ?? 0,
      bestStars: 1,
      lastCompletedAt: 1000 + plays,
    };
  }
  return {
    plays: Object.values(entries).reduce((total, entry) => total + (entry.plays ?? 0), 0),
    xpEarned: 0,
    starsEarned: 0,
    levels,
    lastPlayedAt: 1000,
  } satisfies PrGameProgress;
}

describe('skillMastery', () => {
  const pack = buildLearningPack();

  it('is deterministic for identical input', () => {
    const state = emptyProgression();
    expect(skillMastery(pack, state, 'skill-numeracy')).toEqual(
      skillMastery(pack, state, 'skill-numeracy'),
    );
  });

  it('starts every sub-skill and the whole skill unmastered with an empty progression', () => {
    const result = skillMastery(pack, emptyProgression(), 'skill-numeracy');
    expect(result.authored).toBe(true);
    expect(result.targeted.map((sub) => sub.name)).toEqual(['counting', 'comparing']);
    expect(result.targeted.every((sub) => sub.mastered === false)).toBe(true);
    expect(result.mastered).toBe(false);
    expect(result.plays).toBe(0);
  });

  it('explains its evidence in plain reasons', () => {
    const result = skillMastery(pack, emptyProgression(), 'skill-numeracy');
    expect(result.reasons[0]).toContain('Practised Numeracy across 6 levels 0 times');
    expect(result.reasons.some((reason) => reason.includes('still growing'))).toBe(true);
  });

  it('masters an authored sub-skill only after pooled plays at mastery accuracy', () => {
    const state = emptyProgression();
    state.games['game-count'] = progressFor('game-count', {
      'count-level-1': { plays: 2, accuracy: 1 },
      'count-level-2': { plays: 4, accuracy: 1 },
    });
    const result = skillMastery(pack, state, 'skill-numeracy');
    const counting = result.targeted.find((sub) => sub.name === 'counting');
    expect(counting).toMatchObject({ levelCount: 2, plays: 6, mastered: true });
    expect(counting?.weightedAccuracy).toBe(1);
    expect(result.mastered).toBe(false);
  });

  it('declines to call a play-ahead of a short pool mastered', () => {
    const state = emptyProgression();
    // Two plays of a two-level sub-skill is below the pooled threshold (MASTERY_PLAYS * 2 = 6).
    state.games['game-count'] = progressFor('game-count', {
      'count-level-1': { plays: 1, accuracy: 1 },
      'count-level-2': { plays: 1, accuracy: 1 },
    });
    const result = skillMastery(pack, state, 'skill-numeracy');
    expect(result.targeted.find((sub) => sub.name === 'counting')?.mastered).toBe(false);
  });

  it('masters the whole skill when every authored sub-skill and the whole pool qualify', () => {
    const state = emptyProgression();
    state.games['game-count'] = progressFor('game-count', {
      'count-level-1': { plays: 2, accuracy: 1 },
      'count-level-2': { plays: 4, accuracy: 1 },
      'count-level-3': { plays: 5, accuracy: 0.9 },
      'count-level-4': { plays: 3, accuracy: 1 },
    });
    state.games['game-plus'] = progressFor('game-plus', {
      'plus-level-11': { plays: 5, accuracy: 1 },
    });
    const result = skillMastery(pack, state, 'skill-numeracy');
    expect(result.targeted.every((sub) => sub.mastered)).toBe(true);
    expect(result.mastered).toBe(true);
    expect(result.weightedAccuracy).toBeGreaterThanOrEqual(0.9);
  });

  it('falls back to whole-level outcomes when a skill authors no sub-skills', () => {
    const state = emptyProgression();
    state.games['game-pattern'] = progressFor('game-pattern', {
      'pattern-level-1': { plays: 3, accuracy: 1 },
    });
    const result = skillMastery(pack, state, 'skill-logic');
    expect(result.authored).toBe(false);
    expect(result.targeted).toEqual([]);
    expect(result.mastered).toBe(true);
    expect(result.reasons.some((reason) => reason.includes('whole-level outcomes'))).toBe(true);
  });

  it('reports an unknown skill as unmastered with an explanatory reason', () => {
    const result = skillMastery(pack, emptyProgression(), 'skill-nope');
    expect(result.mastered).toBe(false);
    expect(result.reasons[0]).toContain('No authored skill matches skill-nope');
  });
});
