import type { PersistedAdventure } from '@/adventure/persistence';
import { isPersistedAdventure } from '@/adventure/persistence';
import { getRepositories } from '@/sync/runtime';

/**
 * Persists and loads adventure run snapshots to local SQLite. Runs are child-scoped and local-only:
 * the durable completed-adventure record lives in the progression blob, so this table can be treated
 * as a cache of "what was on screen when the child put the phone down".
 */

export async function persistAdventureRun(
  parentUid: string | null,
  childId: string,
  snapshot: PersistedAdventure,
  now: number,
): Promise<void> {
  const repos = await getRepositories();
  await repos.adventureRuns.upsert(
    parentUid ?? '',
    childId,
    snapshot.adventureId,
    JSON.stringify(snapshot),
    now,
  );
}

/** Removes a run snapshot; used when a stored row no longer restores (content changed underneath). */
export async function removeAdventureRun(
  parentUid: string | null,
  childId: string,
  adventureId: string,
): Promise<void> {
  const repos = await getRepositories();
  await repos.adventureRuns.remove(parentUid ?? '', childId, adventureId);
}

/** Loads every run snapshot for a parent, dropping rows that are not well-formed persisted snapshots. */
export async function loadAdventureRunsForParent(
  parentUid: string,
): Promise<Record<string, Record<string, PersistedAdventure>>> {
  const repos = await getRepositories();
  const rows = await repos.adventureRuns.listByParent(parentUid);
  const byChild: Record<string, Record<string, PersistedAdventure>> = {};
  for (const row of rows) {
    let snapshot: unknown;
    try {
      snapshot = JSON.parse(row.stateJson) as unknown;
    } catch {
      continue;
    }
    if (!isPersistedAdventure(snapshot)) {
      continue;
    }
    const childRuns = (byChild[row.childId] ??= {});
    childRuns[row.adventureId] = snapshot;
  }
  return byChild;
}
