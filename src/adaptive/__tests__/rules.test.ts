import { describe, expect, it } from '@jest/globals';

import { emptyProgression } from '@/progression/types';
import type { ProgressionState } from '@/progression/types';

import { levelMastery, MASTERY_ACCURACY, MASTERY_PLAYS, REVIEW_ACCURACY } from '@/adaptive/rules';

function progressWith(level: { plays: number; bestAccuracy: number }): ProgressionState {
  return {
    ...emptyProgression(),
    games: {
      'game-1': {
        plays: level.plays,
        xpEarned: 0,
        starsEarned: 0,
        lastPlayedAt: null,
        levels: {
          'level-1': {
            plays: level.plays,
            bestScore: 0,
            bestAccuracy: level.bestAccuracy,
            bestStars: 1,
            lastCompletedAt: 1,
          },
        },
      },
    },
  };
}

describe('levelMastery', () => {
  it('reports an unplayed level as unmastered with zero plays', () => {
    const mastery = levelMastery(emptyProgression(), 'game-1', 'level-1');
    expect(mastery).toEqual({ plays: 0, bestAccuracy: 0, mastered: false });
  });

  it('does not master partial progress below the play threshold', () => {
    const mastery = levelMastery(
      progressWith({ plays: MASTERY_PLAYS - 1, bestAccuracy: 1 }),
      'game-1',
      'level-1',
    );
    expect(mastery.mastered).toBe(false);
  });

  it('does not master accuracy below the threshold', () => {
    const mastery = levelMastery(
      progressWith({ plays: MASTERY_PLAYS, bestAccuracy: MASTERY_ACCURACY - 0.01 }),
      'game-1',
      'level-1',
    );
    expect(mastery.mastered).toBe(false);
  });

  it('masters at exactly the play and accuracy thresholds', () => {
    const mastery = levelMastery(
      progressWith({ plays: MASTERY_PLAYS, bestAccuracy: MASTERY_ACCURACY }),
      'game-1',
      'level-1',
    );
    expect(mastery).toEqual({
      plays: MASTERY_PLAYS,
      bestAccuracy: MASTERY_ACCURACY,
      mastered: true,
    });
  });

  it('exported thresholds keep mastery strict and review permissive', () => {
    expect(MASTERY_PLAYS).toBeGreaterThan(1);
    expect(MASTERY_ACCURACY).toBeGreaterThan(REVIEW_ACCURACY);
  });
});
