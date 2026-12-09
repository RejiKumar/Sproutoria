import { describe, expect, it } from '@jest/globals';

import { targetedReview } from '@/adaptive/review';
import { emptyProgression } from '@/progression/types';

import { buildLearningPack } from './fixtures';

describe('targetedReview', () => {
  const pack = buildLearningPack();

  function stateWithTags(...tags: string[]) {
    const state = emptyProgression();
    state.demonstratedMisconceptionTags = [...tags];
    return state;
  }

  /**
   * A state where count-level-1..3 are completed, so count-level-2..4 are reachable and the review
   * can surface their questions. `plus-level-11` stays gated unless the test explicitly unlocks it.
   */
  function progressedState(...tags: string[]) {
    const state = stateWithTags(...tags);
    state.games['game-count'] = {
      plays: 3,
      xpEarned: 0,
      starsEarned: 0,
      levels: {
        'count-level-1': {
          plays: 1,
          bestScore: 100,
          bestAccuracy: 1,
          bestStars: 3,
          lastCompletedAt: 1,
        },
        'count-level-2': {
          plays: 1,
          bestScore: 100,
          bestAccuracy: 1,
          bestStars: 3,
          lastCompletedAt: 1,
        },
        'count-level-3': {
          plays: 1,
          bestScore: 100,
          bestAccuracy: 1,
          bestStars: 3,
          lastCompletedAt: 1,
        },
      },
      lastPlayedAt: 1,
    };
    return state;
  }

  it('prefers questions authored against the demonstrated tag, then fills deterministically', () => {
    const selection = targetedReview(pack, progressedState('off-by-one'), 'skill-numeracy', 3);
    expect(selection.targetedTags).toEqual(['off-by-one']);
    // cq-1 and cq-4 carry off-by-one; cq-2 carries the unrelated counted-twice, so it fills.
    expect(selection.questionIds).toEqual(['cq-1', 'cq-4', 'cq-2']);
    expect(selection.fillCount).toBe(1);
  });

  it('returns nothing when no demonstrated tag is demonstrated', () => {
    const selection = targetedReview(pack, emptyProgression(), 'skill-numeracy');
    expect(selection.questionIds).toEqual([]);
    expect(selection.targetedTags).toEqual([]);
    expect(selection.fillCount).toBe(0);
  });

  it('never invents a tag that is not in the skill DNA', () => {
    const selection = targetedReview(
      pack,
      stateWithTags('off-by-one', 'made-up-tag'),
      'skill-numeracy',
    );
    expect(selection.targetedTags).toEqual(['off-by-one']);
  });

  it('ignores demonstrated tags that belong to another skill', () => {
    // A tag demonstrated in another skill is not recoverable here; only canonical numeracy tags are.
    const selection = targetedReview(
      pack,
      stateWithTags('counting-out-of-order'),
      'skill-numeracy',
    );
    expect(selection.targetedTags).toEqual([]);
    expect(selection.questionIds).toEqual([]);
  });

  it('never reaches into a locked or gated level', () => {
    // pq-5 (counted-twice) lives in plus-level-11, past the free range and un-unlocked: it must not
    // surface even though it carries the very tag being recovered from.
    const selection = targetedReview(pack, progressedState('counted-twice'), 'skill-numeracy', 10);
    expect(selection.questionIds).toContain('cq-2');
    expect(selection.questionIds).not.toContain('pq-5');
  });

  it('honours an unlock by admitting the previously gated level', () => {
    const state = progressedState('counted-twice');
    // Recursing past the free range also needs the preceding level played, like any other level.
    state.games['game-plus'] = {
      plays: 1,
      xpEarned: 0,
      starsEarned: 0,
      levels: {
        'plus-level-10': {
          plays: 1,
          bestScore: 100,
          bestAccuracy: 1,
          bestStars: 3,
          lastCompletedAt: 1,
        },
      },
      lastPlayedAt: 1,
    };
    state.rewardedUnlocks = ['plus-level-11'];
    state.startedLevelIds = ['plus-level-11'];
    const selection = targetedReview(pack, state, 'skill-numeracy', 10);
    expect(selection.questionIds).toContain('pq-5');
  });

  it('is deterministic for identical input', () => {
    const state = progressedState('off-by-one', 'counted-twice');
    expect(targetedReview(pack, state, 'skill-numeracy', 4)).toEqual(
      targetedReview(pack, state, 'skill-numeracy', 4),
    );
  });

  it('filters demonstrated tags through the skill DNA when the skill is unknown', () => {
    const selection = targetedReview(pack, stateWithTags('off-by-one'), 'skill-nope');
    expect(selection.reason).toContain('No authored skill matches skill-nope');
    expect(selection.questionIds).toEqual([]);
  });
});
