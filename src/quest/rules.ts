import type { QuestRecord } from '@/quest/types';

function record(partial: Partial<QuestRecord> = {}): QuestRecord {
  return {
    questId: '',
    childId: '',
    scope: 'child',
    state: 'proposed',
    requestedAt: null,
    confirmedAt: null,
    ...partial,
  };
}

/**
 * The child says they did it. Whether the quest was already `proposed` by a parent (family quest) or
 * started by the child independently (child quest), this is the moment the quest becomes
 * `awaiting-confirmation`. The state machine ignores a repeat — an already-completed quest has no
 * reason to regress — so a double-tap cannot count twice, and rewards are never granted here anyway.
 */
export function markQuestDone(
  current: QuestRecord | null,
  questId: string,
  childId: string,
  at: number,
): QuestRecord {
  if (current && (current.state === 'completed' || current.state === 'awaiting-confirmation')) {
    return current;
  }
  return record({
    questId,
    childId,
    scope: current?.scope ?? 'child',
    state: 'awaiting-confirmation',
    requestedAt: current?.requestedAt ?? at,
    confirmedAt: null,
  });
}

/**
 * A parent proposes a family quest for the child to complete together with them. The parent starts it
 * (`proposed`); the child finishes the task (`markQuestDone`), and only then does it wait on
 * confirmation. The child only ever sees family quests a parent has proposed.
 */
export function proposeFamilyQuest(
  current: QuestRecord | null,
  questId: string,
  childId: string,
  at: number,
): QuestRecord {
  if (current && (current.state === 'completed' || current.state === 'awaiting-confirmation')) {
    return current;
  }
  return record({
    questId,
    childId,
    scope: 'family',
    state: 'proposed',
    requestedAt: at,
    confirmedAt: null,
  });
}

/**
 * The parent confirms a quest that is awaiting confirmation. This is the guarded transition: only an
 * `awaiting-confirmation` record can be confirmed, and this transition is the sole path to crediting
 * rewards (the store calls the progression grant exactly when the returned state becomes `completed`).
 * A quest that is `proposed` or already `completed` is returned unchanged, so a double confirmation is
 * a no-op at the record level and the progression grant is idempotent too.
 */
export function confirmQuest(current: QuestRecord, at: number): QuestRecord {
  if (current.state !== 'awaiting-confirmation') {
    return current;
  }
  return {
    ...current,
    state: 'completed',
    confirmedAt: at,
  };
}
