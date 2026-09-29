import { creationFromRow } from '@/creation/normalise';
import type { Creation } from '@/creation/types';
import type { Repositories } from '@/db';
import { getRepositories } from '@/sync/runtime';

/**
 * Creation persistence is local-only: there is no cloud home for a child's own creation, so these
 * writes never enqueue a sync op and never touch the network. The parent uid is still recorded
 * because SQLite tables are parent-scoped — an unsigned-in parent's child simply uses the empty uid
 * the same way progression does at startup.
 */
export async function persistCreation(parentUid: string, creation: Creation): Promise<void> {
  const repos = await getRepositories();
  await repos.creations.upsert({
    parentUid,
    childId: creation.childId,
    creationId: creation.id,
    kind: creation.kind,
    packName: creation.packName,
    levelId: creation.levelId,
    gameId: creation.gameId,
    title: creation.title,
    input: creation.input,
    createdAt: creation.createdAt,
  });
}

/** Loads every locally stored creation for a parent, discarding malformed rows (startup hydration). */
export async function loadCreationsForParent(
  parentUid: string,
): Promise<Record<string, Creation[]>> {
  const repos: Repositories = await getRepositories();
  const rows = await repos.creations.listByParent(parentUid);
  const byChild: Record<string, Creation[]> = {};
  for (const row of rows) {
    const creation = creationFromRow(row);
    if (!creation) {
      continue;
    }
    const list = byChild[creation.childId] ?? [];
    list.push(creation);
    byChild[creation.childId] = list;
  }
  return byChild;
}
