import { describe, expect, it } from '@jest/globals';

import type { LevelDefinition } from '@/data/model/content';

import { explainRecommendation } from '@/adaptive/explain';
import type { LevelRecommendation, RecommendationReason } from '@/adaptive/recommend';

const LEVEL: LevelDefinition = {
  id: 'level-2',
  gameId: 'game-1',
  order: 2,
  questionIds: [],
  rewardIds: [],
};

function recommendation(reason: RecommendationReason): LevelRecommendation {
  return { level: LEVEL, reason };
}

describe('explainRecommendation', () => {
  it.each<[RecommendationReason, string]>([
    ['first', 'Start at level 2.'],
    ['next', 'Try level 2.'],
    ['practice', 'Great practice on level 2.'],
    ['review', 'Warm up on level 2.'],
  ])('maps %s to stable copy', (reason, expected) => {
    expect(explainRecommendation(recommendation(reason))).toBe(expected);
  });

  it('is deterministic for the same recommendation', () => {
    const recommendationInput = recommendation('next');
    expect(explainRecommendation(recommendationInput)).toBe(
      explainRecommendation(recommendationInput),
    );
  });
});
