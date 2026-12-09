import type { ContentPack, LevelDefinition } from '@/data/model/content';
import { levelIsAccessible } from '@/progression/levelGate';
import type { ProgressionState } from '@/progression/types';

/**
 * Targeted review — where to keep practising a skill.
 *
 * Pure and deterministic like skill mastery. It reads the demonstrated misconception tags the child
 * has actually accumulated and prefers questions authored against those exact tags, so recovery
 * re-teaches the demonstrated mistake rather than a random question. It never invents a tag, never
 * reaches into a locked or gated level, and never mutates progression — it only reads it.
 */

export interface ReviewSelection {
  skillId: string;
  /** Question ids to practise, preferred (tagged) first, in level then question order. */
  questionIds: string[];
  /** The demonstrated tags this skill can address; empty when there is nothing to recover. */
  targetedTags: string[];
  /** Questions that never demonstrate a targeted tag and simply fill the selection. */
  fillCount: number;
  reason: string;
}

export const DEFAULT_REVIEW_SIZE = 5;

export function targetedReview(
  pack: ContentPack,
  state: ProgressionState,
  skillId: string,
  count: number = DEFAULT_REVIEW_SIZE,
): ReviewSelection {
  const skill = pack.skills.find((candidate) => candidate.id === skillId);
  if (!skill) {
    return {
      skillId,
      questionIds: [],
      targetedTags: [],
      fillCount: 0,
      reason: `No authored skill matches ${skillId}.`,
    };
  }

  const canonicalTags = skill.dna?.misconceptionTags ?? [];
  const targetedTags = state.demonstratedMisconceptionTags.filter((tag) =>
    canonicalTags.includes(tag),
  );

  if (targetedTags.length === 0) {
    return {
      skillId,
      questionIds: [],
      targetedTags: [],
      fillCount: 0,
      reason: `No demonstrated misconception to recover in ${skill.name} yet.`,
    };
  }

  const gameIds = new Set(
    pack.games.filter((game) => game.skillIds.includes(skillId)).map((game) => game.id),
  );
  const questionIndex = new Map(pack.questions.map((question, index) => [question.id, index]));

  const accessibleLevels: LevelDefinition[] = [];
  for (const game of pack.games) {
    if (!gameIds.has(game.id)) {
      continue;
    }
    const levels = pack.levels
      .filter((level) => level.gameId === game.id)
      .sort((a, b) => a.order - b.order);
    for (const level of levels) {
      if (levelIsAccessible(pack, state, level)) {
        accessibleLevels.push(level);
      }
    }
  }

  interface RankedQuestion {
    id: string;
    levelOrder: number;
    position: number;
    matches: number;
  }

  // Global, deterministic traversal order: accessible levels in game/level order, then each level's
  // authored question order. Ties later are broken with these same numbers, never with randomness.
  const available: RankedQuestion[] = [];
  let position = 0;
  for (const level of accessibleLevels) {
    for (const questionId of level.questionIds) {
      const question = pack.questions[questionIndex.get(questionId) ?? -1];
      if (!question || question.gameId !== level.gameId) {
        continue;
      }
      const matches = (question.misconceptionTags ?? []).filter((tag) =>
        targetedTags.includes(tag),
      ).length;
      available.push({
        id: questionId,
        levelOrder: level.order,
        position,
        matches,
      });
      position += 1;
    }
  }

  available.sort((a, b) => {
    if (a.matches !== b.matches) {
      return b.matches - a.matches;
    }
    if (a.levelOrder !== b.levelOrder) {
      return a.levelOrder - b.levelOrder;
    }
    return a.position - b.position;
  });

  const size = Math.max(0, Math.floor(count));
  const questionIds = available.slice(0, size).map((item) => item.id);
  let fillCount = 0;
  for (const id of questionIds) {
    const question = pack.questions[questionIndex.get(id) ?? -1];
    if ((question?.misconceptionTags ?? []).every((tag) => !targetedTags.includes(tag))) {
      fillCount += 1;
    }
  }

  return {
    skillId,
    questionIds,
    targetedTags,
    fillCount,
    reason: `Recovery favouring ${targetedTags.join(', ')} across ${accessibleLevels.length} accessible levels.`,
  };
}
