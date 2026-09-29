import type { ProgressionState } from '@/progression/types';

/**
 * Records that a child finished a Teach prompt set. Only the completion and its context are recorded
 * — never the child's spoken or typed words — and the prompt-set id is a stable authored key, so a
 * replayed finish (re-render, navigation, restart) stays a single record that cannot grow the blob.
 */
export function applyTeachCompletion(
  state: ProgressionState,
  promptSetId: string,
  completedAt: number,
): ProgressionState {
  if (state.taughtPromptIds.includes(promptSetId)) {
    return state;
  }
  return {
    ...state,
    taughtPromptIds: [...state.taughtPromptIds, promptSetId],
    updatedAt: completedAt,
  };
}

/** Whether the child has already taught back a prompt set. */
export function hasTaughtPromptSet(state: ProgressionState, promptSetId: string): boolean {
  return state.taughtPromptIds.includes(promptSetId);
}
