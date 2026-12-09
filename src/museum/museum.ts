import type { ContentPack, RewardKind } from '@/data/model/content';
import type { ProgressionState } from '@/progression/types';

/**
 * The Knowledge Museum is derived, not stored: every artifact follows from the child's persisted
 * collected rewards, so it cannot drift from progression and it cannot be granted twice — the same
 * reward id is collected at most once, whatever the completion history says. It is the additive-free
 * counterpart to `src/creation/`: nothing here is persisted in its own right.
 */
export const MUSEUM_PAGE_SIZE = 50;

export interface MuseumArtifact {
  rewardId: string;
  name: string;
  kind: RewardKind;
  value: number;
}

export interface MuseumOverview {
  artifacts: MuseumArtifact[];
  total: number;
  hasMore: boolean;
}

/** Every collected reward distilled into an artifact, in pack order. Pack-bounded, always unique. */
export function museumArtifacts(pack: ContentPack, progress: ProgressionState): MuseumArtifact[] {
  const collected = new Set(progress.collectedRewardIds);
  const artifacts: MuseumArtifact[] = [];
  for (const reward of pack.rewards) {
    if (collected.has(reward.id)) {
      artifacts.push({
        rewardId: reward.id,
        name: reward.name,
        kind: reward.kind,
        value: reward.value ?? 1,
      });
    }
  }
  return artifacts;
}

/**
 * The browse boundary: the museum list renders summaries from one bounded page, so a child with many
 * artifacts never has every detail mounted at once. `total`/`hasMore` let a surface show the scale
 * and page onward without loading everything.
 */
export function museumOverview(pack: ContentPack, progress: ProgressionState): MuseumOverview {
  const artifacts = museumArtifacts(pack, progress);
  const total = artifacts.length;
  return {
    artifacts: artifacts.slice(0, MUSEUM_PAGE_SIZE),
    total,
    hasMore: total > MUSEUM_PAGE_SIZE,
  };
}
