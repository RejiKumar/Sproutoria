import type { ContentPack, RewardDefinition } from '@/data/model/content';

import { starsForAccuracy } from '@/progression/rules';
import type { ProgressionState } from '@/progression/types';

/**
 * The one place World and Progress read reward totals from. Both screens call this, so the stars,
 * points, diamonds, and gifts they show can never disagree, and none of them is a screen-local
 * counter.
 *
 * Values come from content and the existing rules:
 * - stars - `totalStars`, awarded by the existing accuracy bands
 * - points - `totalXp`, awarded by the existing XP formula
 * - diamonds - collected rewards whose content kind is `currency`, times their content `value`
 * - gifts - collected rewards whose content kind is `collectible`, minus any that a placed world
 *            item has already consumed
 */
export interface WorldResources {
  stars: number;
  points: number;
  diamonds: number;
  /** Collectible rewards held but not yet placed in the world. */
  gifts: number;
  /** Rewards already consumed by placed world items. */
  spentGifts: number;
}

const DEFAULT_REWARD_VALUE = 1;

export function rewardValue(reward: RewardDefinition | undefined): number {
  if (!reward || typeof reward.value !== 'number' || !Number.isFinite(reward.value)) {
    return DEFAULT_REWARD_VALUE;
  }
  return Math.max(0, Math.trunc(reward.value));
}

/** World items placed by this child, i.e. the collectible rewards that have been spent. */
export function placedRewardIds(worldId: string | null, placedItemIds: string[]): Set<string> {
  if (!worldId) {
    return new Set<string>();
  }
  return new Set(placedItemIds);
}

export function worldResources(
  pack: ContentPack,
  state: ProgressionState,
  worldId: string | null = null,
  placedItemIds: string[] = [],
): WorldResources {
  const rewardsById = new Map(pack.rewards.map((reward) => [reward.id, reward]));

  let diamonds = 0;
  let collectedCollectibles = 0;
  const consumedRewardIds = placedRewardIds(worldId, placedItemIds);

  for (const rewardId of state.collectedRewardIds) {
    const reward = rewardsById.get(rewardId);
    if (!reward) continue;
    if (reward.kind === 'currency') {
      diamonds += rewardValue(reward);
    } else if (reward.kind === 'collectible') {
      collectedCollectibles += rewardValue(reward);
    }
  }

  // A placed world item consumes the collectible reward that unlocked it; a consumed reward still
  // counts toward the lifetime collection total, but not toward what is left to place.
  let spentGifts = 0;
  for (const itemId of consumedRewardIds) {
    const item = pack.items.find((entry) => entry.id === itemId);
    const rewardId = item?.unlockRewardId;
    if (rewardId && rewardsById.get(rewardId)?.kind === 'collectible') {
      spentGifts += rewardValue(rewardsById.get(rewardId));
    }
  }

  return {
    stars: state.totalStars,
    points: state.totalXp,
    diamonds,
    gifts: Math.max(0, collectedCollectibles - spentGifts),
    spentGifts,
  };
}

/** Per-game points and stars, for the Progress hero and the World node captions. */
export function gameResources(
  state: ProgressionState,
  gameId: string,
): { points: number; stars: number; plays: number } {
  const game = state.games[gameId];
  return {
    points: game?.xpEarned ?? 0,
    stars: game?.starsEarned ?? 0,
    plays: game?.plays ?? 0,
  };
}

/** Star band for a level, so previews show the same rule the award uses. */
export function previewStars(accuracy: number): number {
  return starsForAccuracy(accuracy);
}
