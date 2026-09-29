import { describe, expect, it } from '@jest/globals';

import { demonstratedMisconceptionsFromResult } from '@/adaptive/demonstrated';
import type { SessionResult } from '@/game/types';

import { buildLearningPack } from './fixtures';

function result(attempts: SessionResult['attempts']): SessionResult {
  return {
    gameId: 'game-count',
    gameName: 'Counting',
    levelId: 'count-level-1',
    levelOrder: 1,
    sessionId: 'session-1',
    attempts,
    score: 100,
    accuracy: 0.5,
    rewarded: [],
  };
}

describe('demonstratedMisconceptionsFromResult', () => {
  const pack = buildLearningPack();

  it('collects the tags of questions answered incorrectly, in first-seen order', () => {
    expect(
      demonstratedMisconceptionsFromResult(
        pack,
        result([
          { questionId: 'cq-1', correct: false, overtime: false },
          { questionId: 'cq-2', correct: false, overtime: false },
          { questionId: 'cq-3', correct: true, overtime: false },
        ]),
      ),
    ).toEqual(['off-by-one', 'counted-twice']);
  });

  it('de-duplicates a repeatedly demonstrated tag', () => {
    expect(
      demonstratedMisconceptionsFromResult(
        pack,
        result([
          { questionId: 'cq-1', correct: false, overtime: false },
          { questionId: 'cq-1', correct: false, overtime: true },
        ]),
      ),
    ).toEqual(['off-by-one']);
  });

  it('returns nothing when every attempt is correct', () => {
    expect(
      demonstratedMisconceptionsFromResult(
        pack,
        result([
          { questionId: 'cq-1', correct: true, overtime: false },
          { questionId: 'cq-3', correct: true, overtime: false },
        ]),
      ),
    ).toEqual([]);
  });

  it('ignores untagged questions even when answered incorrectly', () => {
    expect(
      demonstratedMisconceptionsFromResult(
        pack,
        result([{ questionId: 'cq-3', correct: false, overtime: false }]),
      ),
    ).toEqual([]);
  });
});
