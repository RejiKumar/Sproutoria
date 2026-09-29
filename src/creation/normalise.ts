import {
  CREATION_INPUT_MAX,
  CREATION_KINDS,
  CREATION_TITLE_MAX,
  type Creation,
} from '@/creation/types';

function isKind(value: unknown): value is Creation['kind'] {
  return typeof value === 'string' && CREATION_KINDS.includes(value as Creation['kind']);
}

/**
 * Defensive hydration for stored creations: every field is shape-checked and bounded, and a record
 * that fails any check is discarded (returns `null`) so it can never crash a surface. The stored
 * record is also the source of truth for identity — the id is persisted, and fields the child owns
 * (title, input) are clamped to their authored bounds rather than trusted wholesale.
 */
export function normaliseCreation(raw: unknown): Creation | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const value = raw as Record<string, unknown>;
  if (
    typeof value.id !== 'string' ||
    value.id.length === 0 ||
    typeof value.childId !== 'string' ||
    value.childId.length === 0 ||
    !isKind(value.kind) ||
    typeof value.packName !== 'string' ||
    value.packName.length === 0 ||
    typeof value.levelId !== 'string' ||
    value.levelId.length === 0 ||
    typeof value.gameId !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.input !== 'string' ||
    typeof value.createdAt !== 'number' ||
    !Number.isFinite(value.createdAt)
  ) {
    return null;
  }

  return {
    id: value.id,
    childId: value.childId,
    kind: value.kind,
    packName: value.packName,
    levelId: value.levelId,
    gameId: value.gameId,
    title: value.title.slice(0, CREATION_TITLE_MAX),
    input: value.input.slice(0, CREATION_INPUT_MAX),
    createdAt: value.createdAt,
  };
}

/** Normalises a stored row, or `null` when the malformed row must be discarded. */
export function creationFromRow(row: {
  childId: unknown;
  creationId: unknown;
  kind: unknown;
  packName: unknown;
  levelId: unknown;
  gameId: unknown;
  title: unknown;
  input: unknown;
  createdAt: unknown;
}): Creation | null {
  return normaliseCreation({
    id: row.creationId,
    childId: row.childId,
    kind: row.kind,
    packName: row.packName,
    levelId: row.levelId,
    gameId: row.gameId,
    title: row.title,
    input: row.input,
    createdAt: row.createdAt,
  });
}
