import type { ProgressionState } from '@/progression/types';

/**
 * Marks an adventure completed and grants its declared rewards.
 *
 * This is *not* a second grant path, despite living next to `applySessionOutcome`: an adventure is
 * not a level, so it has no `gameId`/`levelId` to fold a `SessionOutcome` into without fabricating a
 * phantom level entry in `games`. What it does share with the session pipeline is the contract that
 * matters:
 *
 * - one authoritative state (`ProgressionState`) owns the grant, so the world, resources, models,
 *   museum, and rewards all read the same source of truth;
 * - the grant is idempotent, keyed on `completedAdventureIds`, so replaying a completed adventure —
 *   re-render, navigation, restart, offline retry — cannot double-award its rewards or change
 *   anything;
 * - reward ids land in the same `collectedRewardIds` the level pipeline uses, so a world item gated
 *   on an adventure reward lights up exactly like one gated on a level reward.
 */
export function applyAdventureCompletion(
  state: ProgressionState,
  adventureId: string,
  rewardIds: readonly string[],
  completedAt: number,
): ProgressionState {
  if (state.completedAdventureIds.includes(adventureId)) {
    return state;
  }
  const collected = new Set(state.collectedRewardIds);
  for (const id of rewardIds) {
    collected.add(id);
  }
  return {
    ...state,
    collectedRewardIds: [...collected],
    completedAdventureIds: [...state.completedAdventureIds, adventureId],
    updatedAt: completedAt,
  };
}

/** Whether an adventure id's completion has already been granted. */
export function hasCompletedAdventure(state: ProgressionState, adventureId: string): boolean {
  return state.completedAdventureIds.includes(adventureId);
}
