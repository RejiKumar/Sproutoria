/**
 * On-device creations are the one genuinely new kind of data a child produces, so they get their own
 * storage and definition. The kind vocabulary is fixed and authored (validation rejects anything
 * else), the stored record carries the pack and level the creation was made from plus the child's own
 * input, and every string is bounded so a stored record cannot grow without limit or crash a surface
 * at render time.
 */

export const CREATION_KINDS = ['story', 'picture', 'song'] as const;

export type CreationKind = (typeof CREATION_KINDS)[number];

export const CREATION_TITLE_MAX = 60;
export const CREATION_INPUT_MAX = 500;

export interface Creation {
  id: string;
  childId: string;
  kind: CreationKind;
  /** The pack the creating child was working in, recorded so the input keeps its context. */
  packName: string;
  /** The level the creation was made from; the child's own input is anchored to a real place. */
  levelId: string;
  gameId: string;
  /** The child's own title for what they made. */
  title: string;
  /** The child's own input: the story text or description of the picture or song. */
  input: string;
  createdAt: number;
}

export interface CreationDraft {
  childId: string;
  kind: CreationKind;
  packName: string;
  levelId: string;
  gameId: string;
  title: string;
  input: string;
}

/** Stable id for a creation, derived from who made it, what kind, and when — never from stored data. */
export function creationIdFrom(draft: CreationDraft, now: number): string {
  return `${draft.childId}:${draft.kind}:${draft.levelId}:${now}`;
}
