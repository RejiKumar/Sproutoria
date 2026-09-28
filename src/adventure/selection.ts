import type { AdventureDefinition, ContentPack } from '@/data/model/content';
import { locationById, allLocations } from '@/data/model/locations';
import { adventureStageLevel, isAdventureResumable } from '@/adventure/runner';
import { hasCompletedAdventure, isPlayableAccess, levelAccess } from '@/progression';
import type { ProgressionState } from '@/progression/types';
import type { AdventureState } from '@/adventure/runner';

/** All authored adventures in authored order. Empty for a pack that declares none. */
export function authoredAdventures(pack: ContentPack): AdventureDefinition[] {
  return pack.adventures ?? [];
}

export function adventureById(
  pack: ContentPack,
  adventureId: string,
): AdventureDefinition | undefined {
  return authoredAdventures(pack).find((adventure) => adventure.id === adventureId);
}

/** The location an adventure changes at its completion, or `undefined` when it is not in the pack. */
export function adventureLocation(pack: ContentPack, adventure: AdventureDefinition) {
  return locationById(pack, adventure.locationId);
}

/** Adventures whose completion changes the given location. */
export function adventuresForLocation(
  pack: ContentPack,
  locationId: string,
): AdventureDefinition[] {
  return authoredAdventures(pack).filter((adventure) => adventure.locationId === locationId);
}

/**
 * Whether a child can start an adventure. An adventure is startable when at least one of its stages
 * resolves to a level the child may actually play — the same `isPlayableAccess` predicate the play
 * route uses — so a storefront can never offer an adventure whose first stage the route would refuse.
 * A completed adventure remains startable (children replay adventures like they replay levels); the
 * journal reports the completion separately.
 */
export function adventureCanStart(
  pack: ContentPack,
  progress: ProgressionState,
  adventure: AdventureDefinition,
): boolean {
  return adventure.stages.some((stage) => {
    const level = adventureStageLevel(pack, progress, stage);
    return isPlayableAccess(levelAccess(pack, progress, level));
  });
}

export type AdventureJournalStatus = 'not-started' | 'in-progress' | 'complete';

export interface AdventureJournalEntry {
  adventure: AdventureDefinition;
  /** Resolved home place, so a journal can group or label adventures by world. */
  locationId: string;
  locationName: string | null;
  status: AdventureJournalStatus;
  /** Whether the child could walk in and play right now. Not whether it is finished. */
  startable: boolean;
  /** 0-based progress through authored stages; the number of stages with a completed summary. */
  stagesComplete: number;
}

/**
 * A journal entry for one adventure: a pure read over progression and the persisted run snapshot.
 * Completion comes from `completedAdventureIds`, not from parsing the run phase, because that list is
 * the single authoritative idempotency record; the run is only for resume detail.
 */
export function adventureJournalEntry(
  pack: ContentPack,
  progress: ProgressionState,
  run: AdventureState | null,
  adventure: AdventureDefinition,
): AdventureJournalEntry {
  const startable = adventureCanStart(pack, progress, adventure);
  const complete = hasCompletedAdventure(progress, adventure.id);
  const resumable = run !== null && isAdventureResumable(run);
  return {
    adventure,
    locationId: adventure.locationId,
    locationName: locationById(pack, adventure.locationId)?.name ?? null,
    status: complete ? 'complete' : resumable ? 'in-progress' : 'not-started',
    startable,
    stagesComplete: run ? run.stages.length : 0,
  };
}

/** Journal for every authored adventure, plus the locations they belong to. */
export function adventureJournal(
  pack: ContentPack,
  progress: ProgressionState,
  runsByAdventure: Readonly<Record<string, AdventureState | null | undefined>>,
): AdventureJournalEntry[] {
  return authoredAdventures(pack).map((adventure) =>
    adventureJournalEntry(pack, progress, runsByAdventure[adventure.id] ?? null, adventure),
  );
}

/** Adventures for every location that declares at least one, keyed by location. */
export function adventuresByLocation(pack: ContentPack): Map<string, AdventureDefinition[]> {
  const grouped = new Map<string, AdventureDefinition[]>();
  for (const location of allLocations(pack)) {
    const entries = adventuresForLocation(pack, location.id);
    if (entries.length > 0) {
      grouped.set(location.id, entries);
    }
  }
  return grouped;
}
