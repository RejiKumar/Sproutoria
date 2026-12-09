/**
 * A quest's lifecycle is a deliberate state machine with exactly one reward moment:
 *
 * - a `child` quest starts absent and jumps to `awaiting-confirmation` the moment the child says
 *   "I did it" — no reward is granted at this point;
 * - a `family` quest is `proposed` first (a parent starts it), then the child marks it done and it
 *   becomes `awaiting-confirmation`;
 * - `awaiting-confirmation` is the *only* state a parent's confirmation can move to `completed`, and
 *   that transition is the only path to crediting the quest's rewards.
 *
 * The store keeps one record per child+quest; a quest a child has never started has no record.
 */
export type QuestScope = 'child' | 'family';

export type QuestState = 'proposed' | 'awaiting-confirmation' | 'completed';

export const QUEST_SCOPES: readonly QuestScope[] = ['child', 'family'];

export interface QuestRecord {
  questId: string;
  childId: string;
  scope: QuestScope;
  state: QuestState;
  /** When the child said "I did it", or when a parent proposed a family quest. */
  requestedAt: number | null;
  /** When a parent confirmed the quest and its rewards were granted. */
  confirmedAt: number | null;
}

export function isActiveQuestState(state: QuestState): boolean {
  return state === 'awaiting-confirmation';
}
