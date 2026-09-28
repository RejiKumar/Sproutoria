import { describe, expect, it } from '@jest/globals';

import { adventureStageSessionId } from '@/adventure/ids';

describe('adventureStageSessionId', () => {
  it('is a pure function of (child, adventure, stage) in that order', () => {
    expect(adventureStageSessionId('child-1', 'adventure-a', 'stage-1')).toBe(
      'child-1:adventure:adventure-a:stage:stage-1',
    );
  });

  it('differs when any of the three inputs differ', () => {
    const base = adventureStageSessionId('child-1', 'adventure-a', 'stage-1');
    expect(adventureStageSessionId('child-2', 'adventure-a', 'stage-1')).not.toBe(base);
    expect(adventureStageSessionId('child-1', 'adventure-b', 'stage-1')).not.toBe(base);
    expect(adventureStageSessionId('child-1', 'adventure-a', 'stage-2')).not.toBe(base);
  });

  it('is identical across calls, so a replay shares one idempotency key', () => {
    expect(adventureStageSessionId('c', 'a', 's')).toBe(adventureStageSessionId('c', 'a', 's'));
  });

  it('leads with the child part, matching the completion scoping', () => {
    // The id must sort/progress by child first so a parent's sessions group together, just like the
    // `wondersprout/...` storage keys group by child before adventure.
    const first = adventureStageSessionId('child-1', 'adventure-a', 'stage-1');
    const second = adventureStageSessionId('child-2', 'adventure-a', 'stage-1');
    expect(first < second).toBe(true);
  });

  it('rejects empty parts rather than minting a broken key', () => {
    expect(() => adventureStageSessionId('', 'a', 's')).toThrow();
    expect(() => adventureStageSessionId('c', '', 's')).toThrow();
    expect(() => adventureStageSessionId('c', 'a', '')).toThrow();
  });
});
