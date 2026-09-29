import type { ProgressionState } from '@/progression/types';

/**
 * Marks a quest completed and grants its declared rewards. This is the parent-confirmation grant and
 * intentionally the *only* grant a quest has: a child marking a quest done records a pending request
 * on the quest store, and nothing touches progression until a parent confirms.
 *
 * It shares the adventure grant's contract:
 *
 * - one authoritative state (`ProgressionState`) owns the credit, so world, resources, and museum all
 *   read the same source of truth as for level rewards;
 * - the grant is idempotent, keyed on `completedQuestIds`, so a repeated confirmation — re-render,
 *   navigation, restart, offline retry — cannot credit the rewards twice;
 * - reward ids land in the same `collectedRewardIds` the level pipeline uses.
 */
export function applyQuestCompletion(
  state: ProgressionState,
  questId: string,
  rewardIds: readonly string[],
  completedAt: number,
): ProgressionState {
  if (state.completedQuestIds.includes(questId)) {
    return state;
  }
  const collected = new Set(state.collectedRewardIds);
  for (const id of rewardIds) {
    collected.add(id);
  }
  return {
    ...state,
    collectedRewardIds: [...collected],
    completedQuestIds: [...state.completedQuestIds, questId],
    updatedAt: completedAt,
  };
}

/** Whether a quest id's reward grant has already happened. */
export function hasCompletedQuest(state: ProgressionState, questId: string): boolean {
  return state.completedQuestIds.includes(questId);
}
