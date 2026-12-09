import { describe, expect, it } from '@jest/globals';

import { isEntitled, resolveAccess } from '@/billing/entitlements';

describe('resolveAccess', () => {
  it('returns owned when the id is in the owned set', () => {
    expect(resolveAccess('game-1', ['game-1', 'char-2'])).toBe('owned');
  });

  it('returns locked when the id is absent', () => {
    expect(resolveAccess('game-9', ['game-1'])).toBe('locked');
    expect(resolveAccess('game-1', [])).toBe('locked');
  });
});

describe('isEntitled', () => {
  it('is true only for owned ids', () => {
    expect(isEntitled('game-1', ['game-1'])).toBe(true);
    expect(isEntitled('game-1', [])).toBe(false);
  });
});
