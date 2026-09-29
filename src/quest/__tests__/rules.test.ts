import { describe, expect, it } from '@jest/globals';

import { confirmQuest, markQuestDone, proposeFamilyQuest } from '@/quest/rules';
import type { QuestRecord } from '@/quest/types';

const at = 1700000000000;

function childRecord(partial: Partial<QuestRecord> = {}): QuestRecord {
  return {
    questId: 'quest-read-a-book',
    childId: 'slot0',
    scope: 'child',
    state: 'awaiting-confirmation',
    requestedAt: at,
    confirmedAt: null,
    ...partial,
  };
}

describe('quest lifecycle rules', () => {
  it('takes a child quest from absent straight to awaiting-confirmation with no reward', () => {
    const next = markQuestDone(null, 'quest-read-a-book', 'slot0', at);
    expect(next.state).toBe('awaiting-confirmation');
    expect(next.scope).toBe('child');
    expect(next.confirmedAt).toBeNull();
  });

  it('ignores a repeat "I did it" already awaiting or completed', () => {
    const awaiting = markQuestDone(childRecord(), 'quest-read-a-book', 'slot0', at);
    expect(awaiting).toEqual(childRecord());
    const completed = markQuestDone(
      childRecord({ state: 'completed', confirmedAt: at }),
      'quest-read-a-book',
      'slot0',
      at,
    );
    expect(completed.state).toBe('completed');
  });

  it('has a parent propose a family quest into proposed, then the child moves it to confirmation', () => {
    const proposed = proposeFamilyQuest(null, 'quest-garden-together', 'slot0', at);
    expect(proposed.state).toBe('proposed');
    expect(proposed.scope).toBe('family');

    const awaiting = markQuestDone(proposed, 'quest-garden-together', 'slot0', at + 1);
    expect(awaiting.state).toBe('awaiting-confirmation');
    expect(awaiting.requestedAt).toBe(proposed.requestedAt);
  });

  it('never lets a proposed (unfinished) quest be confirmed', () => {
    const proposed = proposeFamilyQuest(null, 'quest-garden-together', 'slot0', at);
    expect(confirmQuest(proposed, at + 1)).toBe(proposed);
  });

  it('confirms only an awaiting-confirmation record, and only once', () => {
    const waiting = childRecord();
    const confirmed = confirmQuest(waiting, at + 5);
    expect(confirmed.state).toBe('completed');
    expect(confirmed.confirmedAt).toBe(at + 5);

    // A second confirmation is a no-op: the record is already complete.
    expect(confirmQuest(confirmed, at + 6)).toBe(confirmed);
  });
});
