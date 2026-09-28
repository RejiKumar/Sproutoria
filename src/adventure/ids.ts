/**
 * Session ids for adventure stages are *supplied by the caller*, never minted inside the pure
 * reducer — that is what makes the reducer replayable. This factory is the caller.
 *
 * The id is a pure function of (child, adventure, stage), so the same stage in the same adventure is
 * always the same session. That is deliberate: the id is the idempotency key of the progression
 * pipeline, so re-running a stage — including resuming a persisted run or replaying an adventure —
 * can never double-award the XP and rewards that stage already granted. It is the same guarantee
 * `sessionIdFromOutcome` gives ordinary levels, with the stable part moved to the front so an
 * adventure stage is *more* idempotent than a level replay, not less.
 *
 * The prefix is a namespaced literal, not a branding string, just like the `wondersprout/` storage
 * keys.
 */
export function adventureStageSessionId(
  childId: string,
  adventureId: string,
  stageId: string,
): string {
  if (!childId || !adventureId || !stageId) {
    throw new Error('adventureStageSessionId requires childId, adventureId, and stageId.');
  }
  return `${childId}:adventure:${adventureId}:stage:${stageId}`;
}
