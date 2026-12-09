import { describe, expect, it } from '@jest/globals';

import { normaliseCreation } from '@/creation/normalise';
import { CREATION_INPUT_MAX, CREATION_TITLE_MAX } from '@/creation/types';

const VALID = {
  id: 'slot0:story:level-3:1700000000000',
  childId: 'slot0',
  kind: 'story',
  packName: 'counting island',
  levelId: 'level-3',
  gameId: 'game-count',
  title: 'The Lost Tunnel',
  input: 'Once, a sprout found a tunnel that led to the counting island.',
  createdAt: 1700000000000,
};

describe('normaliseCreation', () => {
  it('round-trips a well-formed creation unchanged', () => {
    expect(normaliseCreation(VALID)).toEqual(VALID);
  });

  it.each([null, undefined, 42, 'story', [], { levelId: 'x' }])(
    'discards a malformed record (%p)',
    (raw) => {
      expect(normaliseCreation(raw)).toBeNull();
    },
  );

  it.each(['', 7, {}, [], null])('rejects a missing or non-string identity field (%p)', (bad) => {
    expect(normaliseCreation({ ...VALID, id: bad })).toBeNull();
    expect(normaliseCreation({ ...VALID, childId: bad })).toBeNull();
  });

  it('rejects an untyped kind, so stored kind stays in the authored vocabulary', () => {
    expect(normaliseCreation({ ...VALID, kind: 'drawing' })).toBeNull();
    expect(normaliseCreation({ ...VALID, kind: 3 })).toBeNull();
  });

  it('rejects a non-finite creation time', () => {
    expect(normaliseCreation({ ...VALID, createdAt: NaN })).toBeNull();
    expect(normaliseCreation({ ...VALID, createdAt: Infinity })).toBeNull();
    expect(normaliseCreation({ ...VALID, createdAt: 'today' })).toBeNull();
  });

  it('clamps child-owned text to authored bounds instead of trusting it', () => {
    const clamped = normaliseCreation({
      ...VALID,
      title: 'T'.repeat(CREATION_TITLE_MAX + 50),
      input: 'I'.repeat(CREATION_INPUT_MAX + 200),
    });
    expect(clamped?.title).toHaveLength(CREATION_TITLE_MAX);
    expect(clamped?.input).toHaveLength(CREATION_INPUT_MAX);
  });
});
