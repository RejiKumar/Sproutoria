import { describe, expect, it } from '@jest/globals';

import { normaliseQuestRecord } from '@/quest/normalise';

const VALID = {
  questId: 'quest-read-a-book',
  childId: 'slot0',
  scope: 'child',
  state: 'awaiting-confirmation',
  requestedAt: 1700000000000,
  confirmedAt: null,
};

describe('normaliseQuestRecord', () => {
  it('round-trips a well-formed record unchanged', () => {
    expect(normaliseQuestRecord(VALID)).toEqual(VALID);
  });

  it('round-trips a completed record with its confirmation time', () => {
    expect(
      normaliseQuestRecord({ ...VALID, state: 'completed', confirmedAt: 1700000000100 }),
    ).toMatchObject({ state: 'completed', confirmedAt: 1700000000100 });
  });

  it.each([null, undefined, 42, 'quest', [], { questId: 7 }, { questId: '' }])(
    'discards a malformed or unknown record (%p)',
    (raw) => {
      expect(normaliseQuestRecord(raw)).toBeNull();
    },
  );

  it('rejects an unknown scope so the lifecycle vocabulary stays closed', () => {
    expect(normaliseQuestRecord({ ...VALID, scope: 'club' })).toBeNull();
  });

  it('rejects an unknown state so the state machine can never regress', () => {
    expect(normaliseQuestRecord({ ...VALID, state: 'pending' })).toBeNull();
  });

  it('rejects a completed quest that was never confirmed, and a confirmation that is not completed', () => {
    expect(normaliseQuestRecord({ ...VALID, state: 'completed', confirmedAt: null })).toBeNull();
    expect(normaliseQuestRecord({ ...VALID, confirmedAt: 1 })).toBeNull();
  });

  it('clamps nothing and re-derives no identity — bad times become null, ids are kept whole', () => {
    expect(normaliseQuestRecord({ ...VALID, requestedAt: 'soon' })).toMatchObject({
      requestedAt: null,
    });
    expect(normaliseQuestRecord(VALID)?.questId).toBe('quest-read-a-book');
  });
});
