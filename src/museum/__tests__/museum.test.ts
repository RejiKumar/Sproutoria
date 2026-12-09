import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import type { ProgressionState } from '@/progression/types';
import { MUSEUM_PAGE_SIZE, museumArtifacts, museumOverview } from '@/museum/museum';
import { emptyProgression } from '@/progression';

const REWARDED_PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'museum-test', locale: 'en' },
  skills: [],
  worlds: [],
  games: [],
  levels: [],
  questions: [],
  rewards: [
    { id: 'reward-sprout', name: 'Glow Sprout', kind: 'collectible' },
    { id: 'reward-badge', name: 'First Count', kind: 'badge', value: 5 },
    { id: 'reward-currency', name: 'Growing Gem', kind: 'currency', value: 2 },
  ],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

function progress(collected: string[]): ProgressionState {
  return { ...emptyProgression(), collectedRewardIds: collected };
}

describe('Knowledge Museum derivation', () => {
  it('is empty until a reward is collected', () => {
    expect(museumArtifacts(REWARDED_PACK, progress([]))).toEqual([]);
    expect(museumOverview(REWARDED_PACK, progress([])).total).toBe(0);
  });

  it('distils collected rewards into artifacts in pack order', () => {
    const artifacts = museumArtifacts(
      REWARDED_PACK,
      progress(['reward-currency', 'reward-sprout']),
    );
    expect(artifacts.map((artifact) => artifact.rewardId)).toEqual([
      'reward-sprout',
      'reward-currency',
    ]);
    expect(artifacts[0]).toMatchObject({
      rewardId: 'reward-sprout',
      name: 'Glow Sprout',
      kind: 'collectible',
      value: 1,
    });
    expect(artifacts[1].value).toBe(2);
  });

  it('yields each artifact exactly once, whatever the completion history claims', () => {
    // A duplicate collected id cannot happen through normal outcome recording, but a defensive read
    // must still not double-render the museum: the derived view is always unique.
    const artifacts = museumArtifacts(REWARDED_PACK, progress(['reward-badge', 'reward-badge']));
    expect(artifacts).toHaveLength(1);
  });

  it('bounds the list view to one museum page, keeping totals and the hasMore flag', () => {
    const pack: ContentPack = {
      ...REWARDED_PACK,
      rewards: Array.from({ length: MUSEUM_PAGE_SIZE + 10 }, (_, index) => ({
        id: `reward-${index}`,
        name: `Artifact ${index}`,
        kind: 'collectible' as const,
      })),
    };
    const overview = museumOverview(pack, progress(pack.rewards.map((reward) => reward.id)));
    expect(overview.artifacts).toHaveLength(MUSEUM_PAGE_SIZE);
    expect(overview.total).toBe(MUSEUM_PAGE_SIZE + 10);
    expect(overview.hasMore).toBe(true);
  });

  it('reports collected count without mounting every detail', () => {
    const overview = museumOverview(
      REWARDED_PACK,
      progress(['reward-sprout', 'reward-badge', 'reward-currency']),
    );
    expect(overview.total).toBe(3);
    expect(overview.hasMore).toBe(false);
  });
});
