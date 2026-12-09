import type { QuestRecord } from '@/quest/types';
import { QUEST_SCOPES } from '@/quest/types';

/**
 * Defensive hydration for a stored quest record: every field is shape-checked, the state machine's
 * invariances are enforced (a completed quest must hold its confirmation time, and a confirmation time
 * can only sit on a completed quest), and a malformed row is discarded rather than rendered. The
 * stored `questId` is the record's identity, so it is never re-derived from other fields.
 */
export function normaliseQuestRecord(raw: unknown): QuestRecord | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const value = raw as Record<string, unknown>;
  const scopeOk =
    typeof value.scope === 'string' && QUEST_SCOPES.includes(value.scope as QuestRecord['scope']);
  const stateOk =
    typeof value.state === 'string' &&
    ['proposed', 'awaiting-confirmation', 'completed'].includes(value.state);
  const timeOrNull = (input: unknown): number | null =>
    typeof input === 'number' && Number.isFinite(input) ? input : null;

  if (
    typeof value.questId !== 'string' ||
    value.questId.length === 0 ||
    typeof value.childId !== 'string' ||
    value.childId.length === 0 ||
    !scopeOk ||
    !stateOk
  ) {
    return null;
  }

  const entry: QuestRecord = {
    questId: value.questId,
    childId: value.childId,
    scope: value.scope as QuestRecord['scope'],
    state: value.state as QuestRecord['state'],
    requestedAt: timeOrNull(value.requestedAt),
    confirmedAt: timeOrNull(value.confirmedAt),
  };

  // A completed quest must have been confirmed; a confirmation must be on a completed or pending
  // quest. Anything else is a corrupt row that never came from the state machine.
  if (entry.state === 'completed' && entry.confirmedAt === null) {
    return null;
  }
  if (entry.confirmedAt !== null && entry.state !== 'completed') {
    return null;
  }
  return entry;
}
