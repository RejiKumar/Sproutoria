import { normaliseQuestRecord } from '@/quest/normalise';
import type { QuestRecord } from '@/quest/types';
import type { Repositories } from '@/db';
import { getRepositories } from '@/sync/runtime';

/**
 * Quest persistence is local-only, exactly like creations: a quest's lifecycle is a durable record the
 * child and parent act on together, and its cloud home does not exist. These writes never enqueue a
 * sync op. Records are parent-scoped in SQLite but child-scoped in meaning, so `loadQuestRecordsForParent`
 * groups by child the same way creation loading does.
 */
export async function persistQuestRecord(parentUid: string, entry: QuestRecord): Promise<void> {
  const repos: Repositories = await getRepositories();
  await repos.quests.upsert({
    parentUid,
    childId: entry.childId,
    questId: entry.questId,
    scope: entry.scope,
    state: entry.state,
    requestedAt: entry.requestedAt,
    confirmedAt: entry.confirmedAt,
  });
}

/** Loads every locally stored quest record for a parent, grouping by child and discarding malformed rows. */
export async function loadQuestRecordsForParent(
  parentUid: string,
): Promise<Record<string, Record<string, QuestRecord>>> {
  const repos: Repositories = await getRepositories();
  const rows = await repos.quests.listByParent(parentUid);
  const byChild: Record<string, Record<string, QuestRecord>> = {};
  for (const row of rows) {
    const entry = normaliseQuestRecord(row);
    if (!entry) {
      continue;
    }
    const books = byChild[entry.childId] ?? {};
    books[entry.questId] = entry;
    byChild[entry.childId] = books;
  }
  return byChild;
}
