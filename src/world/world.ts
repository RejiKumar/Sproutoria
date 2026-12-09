import type { ContentPack, LocationDefinition, WorldItemDefinition } from '@/data/model/content';
import { allLocations, gamesForLocation, skillKeyOf } from '@/data/model/locations';
import {
  isPlayableAccess,
  levelAccess,
  levelHasBeenPlayed,
  levelIsInProgress,
  levelsForGame,
  type LevelAccess,
} from '@/progression/levelGate';
import type { ProgressionState } from '@/progression/types';

export interface WorldTile {
  item: WorldItemDefinition;
  locked: boolean;
}

export interface WorldZone {
  zone: string;
  items: WorldTile[];
}

export interface WorldState {
  zones: WorldZone[];
  placedCount: number;
  totalCount: number;
}

export function itemsForWorld(pack: ContentPack, worldId: string): WorldItemDefinition[] {
  return pack.items.filter((item) => item.worldId === worldId);
}

export function zonesForWorld(pack: ContentPack, worldId: string): string[] {
  const seen = new Set<string>();
  const zones: string[] = [];
  for (const item of itemsForWorld(pack, worldId)) {
    const zone = item.zone ?? 'default';
    if (!seen.has(zone)) {
      seen.add(zone);
      zones.push(zone);
    }
  }
  return zones;
}

export function itemsByZone(
  pack: ContentPack,
  worldId: string,
): Map<string, WorldItemDefinition[]> {
  const grouped = new Map<string, WorldItemDefinition[]>();
  for (const item of itemsForWorld(pack, worldId)) {
    const zone = item.zone ?? 'default';
    const entries = grouped.get(zone);
    if (entries) {
      entries.push(item);
    } else {
      grouped.set(zone, [item]);
    }
  }
  return grouped;
}

export function isLocked(item: WorldItemDefinition, collectedRewardIds: string[]): boolean {
  if (!item.unlockRewardId) {
    return false;
  }
  return !collectedRewardIds.includes(item.unlockRewardId);
}

export function buildWorldState(
  pack: ContentPack,
  worldId: string,
  collectedRewardIds: string[],
): WorldState {
  const grouped = itemsByZone(pack, worldId);
  const zones: WorldZone[] = zonesForWorld(pack, worldId).map((zone) => ({
    zone,
    items: (grouped.get(zone) ?? []).map((item) => ({
      item,
      locked: isLocked(item, collectedRewardIds),
    })),
  }));
  const all = zones.flatMap((zone) => zone.items);
  return {
    zones,
    placedCount: all.filter((tile) => !tile.locked).length,
    totalCount: all.length,
  };
}

export function rewardsUsedByWorld(pack: ContentPack, worldId: string): string[] {
  const used: string[] = [];
  const seen = new Set<string>();
  for (const item of itemsForWorld(pack, worldId)) {
    if (item.unlockRewardId && !seen.has(item.unlockRewardId)) {
      seen.add(item.unlockRewardId);
      used.push(item.unlockRewardId);
    }
  }
  return used;
}

/**
 * How grown a place looks, derived from how much of its skill the child has actually played. There
 * is no stored "location level": the same progression that earns stars and unlocks levels decides
 * this, so a place can never claim a stage of growth the child has not earned.
 */
export type LocationStage = 'untouched' | 'sprouting' | 'growing' | 'flourishing';

/**
 * Fractions of a location's levels completed at which it reaches each stage. `sprouting` is any
 * progress at all rather than a fraction: a fixed threshold would leave a child who finished 1 of
 * 12 levels looking like they had done nothing, which is both discouraging and not what happened.
 */
const STAGE_THRESHOLDS: [LocationStage, number | null][] = [
  ['flourishing', 1],
  ['growing', 0.5],
  ['sprouting', null],
];

export interface LocationDevelopment {
  location: LocationDefinition;
  /** Games that develop this place, in the pack's game order. */
  gameIds: string[];
  totalLevels: number;
  playedLevels: number;
  inProgressLevels: number;
  /** Completed levels as a 0..1 fraction. Zero when the location has no levels to play. */
  completion: number;
  stage: LocationStage;
  /** True when the child has finished every level of every game that develops this place. */
  isComplete: boolean;
  /**
   * The level a screen should offer next here, or `null` when the child cannot reach anything. Its
   * `access` comes from `levelAccess`, so a place can never advertise a level the child is not
   * allowed to start, and a screen never has to derive the state itself.
   */
  nextLevel: { levelId: string; gameId: string; order: number; access: LevelAccess } | null;
}

/**
 * The development of one place, as a pure function of the pack and the child's persisted
 * progression. Reads only: it performs no writes and does not mutate the state it is given, so the
 * world surface can be recomputed on every render without a store of its own.
 */
export function locationDevelopment(
  pack: ContentPack,
  state: ProgressionState,
  locationId: string,
): LocationDevelopment | null {
  const location = allLocations(pack).find((entry) => entry.id === locationId);
  if (!location) {
    return null;
  }

  // A place develops every level that practises its skill, not only the levels whose game *lives*
  // there. `locationForGame` decides a game's home place by its primary skill, which is what places a
  // game on the map; but if growth also used the primary skill, a place whose skill is only ever a
  // secondary skill could never develop. Pattern Builder is the case in point: its primary is logic
  // (Puzzle Peaks), and restricting growth that way left Creation Garden permanently empty even
  // after the child finished every pattern level. So a level that develops two skills grows two
  // places, and the totals across places intentionally sum to more than the pack's level count.
  const gameIds = gamesForLocation(pack, locationId);

  let totalLevels = 0;
  let playedLevels = 0;
  let inProgressLevels = 0;
  let isComplete = gameIds.length > 0;
  let next: LocationDevelopment['nextLevel'] = null;
  let blocked: LocationDevelopment['nextLevel'] = null;

  for (const gameId of gameIds) {
    const levels = levelsForGame(pack, gameId);
    totalLevels += levels.length;
    for (const level of levels) {
      if (levelHasBeenPlayed(state, gameId, level.id)) {
        playedLevels += 1;
        continue;
      }
      if (levelIsInProgress(state, level)) {
        inProgressLevels += 1;
      }
      const access = levelAccess(pack, state, level);
      const candidate = { levelId: level.id, gameId, order: level.order, access };
      if (isPlayableAccess(access)) {
        if (!next) {
          next = candidate;
        }
      } else if (!blocked) {
        // Kept so a place can still say *why* it is not offering anything: the child waits on this
        // level's reward rather than being told the place is simply empty.
        blocked = candidate;
      }
    }
    if (
      levels.length === 0 ||
      levels.some((level) => !levelHasBeenPlayed(state, gameId, level.id))
    ) {
      isComplete = false;
    }
  }

  const completion = totalLevels > 0 ? playedLevels / totalLevels : 0;
  const stage: LocationStage =
    STAGE_THRESHOLDS.find(([name, threshold]) =>
      threshold === null ? playedLevels > 0 : completion >= threshold,
    )?.[0] ?? 'untouched';

  return {
    location,
    gameIds,
    totalLevels,
    playedLevels,
    inProgressLevels,
    completion,
    stage,
    isComplete,
    nextLevel: next ?? blocked,
  };
}

/** Every authored location's development, in authored order. */
export function buildLocationStates(
  pack: ContentPack,
  state: ProgressionState,
): LocationDevelopment[] {
  const states: LocationDevelopment[] = [];
  for (const location of allLocations(pack)) {
    const development = locationDevelopment(pack, state, location.id);
    if (development) {
      states.push(development);
    }
  }
  return states;
}

/** The canonical skill key a location develops, for a screen that labels a place by its skill. */
export function locationSkillKey(pack: ContentPack, locationId: string) {
  const location = allLocations(pack).find((entry) => entry.id === locationId);
  return location ? skillKeyOf(pack, location.skillId) : undefined;
}
