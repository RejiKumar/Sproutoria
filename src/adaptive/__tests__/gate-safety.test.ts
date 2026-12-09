import { describe, expect, it } from '@jest/globals';

import { skillMastery } from '@/adaptive/mastery';
import { targetedReview } from '@/adaptive/review';
import { emptyProgression } from '@/progression/types';
import type { ProgressionState } from '@/progression/types';

import { buildLearningPack } from './fixtures';

/**
 * Gate safety: the learning engine must be a pure, read-only function of (pack, progression). It may
 * never choose a locked or gated level, never mutate the progression it is handed, and never return
 * numbers the UI cannot render.
 */
describe('learning engine gate safety', () => {
  const pack = buildLearningPack();
  const skills = ['skill-numeracy', 'skill-logic', 'skill-nope'];
  const allQuestionIds = new Set(pack.questions.map((question) => question.id));

  function sampleStates(): ProgressionState[] {
    const fresh = emptyProgression();
    const recovering = emptyProgression();
    recovering.demonstratedMisconceptionTags = ['off-by-one', 'counted-twice'];
    const partlyPlayed = emptyProgression();
    partlyPlayed.games['game-count'] = {
      plays: 2,
      xpEarned: 0,
      starsEarned: 0,
      levels: {
        'count-level-1': {
          plays: 2,
          bestScore: 100,
          bestAccuracy: 1,
          bestStars: 3,
          lastCompletedAt: 10,
        },
      },
      lastPlayedAt: 10,
    };
    const unlocked = emptyProgression();
    unlocked.rewardedUnlocks = ['plus-level-11'];
    unlocked.startedLevelIds = ['plus-level-11'];
    unlocked.demonstratedMisconceptionTags = ['counted-twice'];
    return [fresh, recovering, partlyPlayed, unlocked];
  }

  it('never mutates the progression it is given', () => {
    for (const state of sampleStates()) {
      const before = JSON.stringify(state);
      for (const skill of skills) {
        skillMastery(pack, state, skill);
        targetedReview(pack, state, skill, 5);
      }
      expect(JSON.stringify(state)).toBe(before);
    }
  });

  it('only ever returns authored questions that exist', () => {
    for (const state of sampleStates()) {
      for (const skill of skills) {
        for (const id of targetedReview(pack, state, skill, 5).questionIds) {
          expect(allQuestionIds.has(id)).toBe(true);
          expect(pack.questions.find((question) => question.id === id)).toBeDefined();
        }
      }
    }
  });

  it('never returns non-finite mastery numbers', () => {
    for (const state of sampleStates()) {
      for (const skill of skills) {
        const result = skillMastery(pack, state, skill);
        expect(Number.isFinite(result.weightedAccuracy)).toBe(true);
        expect(Number.isFinite(result.plays)).toBe(true);
        for (const sub of result.targeted) {
          expect(Number.isFinite(sub.weightedAccuracy)).toBe(true);
          expect(Number.isFinite(sub.plays)).toBe(true);
        }
      }
    }
  });

  it('review never selects questions from a level the child cannot play', () => {
    for (const state of sampleStates()) {
      const selection = targetedReview(pack, state, 'skill-numeracy', 100);
      for (const id of selection.questionIds) {
        const question = pack.questions.find((entry) => entry.id === id);
        const level = pack.levels.find((entry) => entry.id === question?.levelId);
        expect(level).toBeDefined();
        const playable =
          (level?.order ?? Number.MAX_SAFE_INTEGER) <= 10 ||
          state.rewardedUnlocks.includes(level?.id ?? '');
        expect(playable).toBe(true);
      }
    }
  });
});
