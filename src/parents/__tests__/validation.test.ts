import { describe, expect, it } from '@jest/globals';

import { canAddChild, validateChildProfile } from '@/parents/validation';

describe('validateChildProfile', () => {
  it('accepts a valid nickname, avatar, and age band', () => {
    const result = validateChildProfile({
      nickname: '  Mia  ',
      avatarId: 'sprout-flower',
      ageBand: 'early',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.nickname).toBe('Mia');
      expect(result.input.avatarId).toBe('sprout-flower');
      expect(result.input.ageBand).toBe('early');
    }
  });

  it('rejects an empty nickname after trimming', () => {
    const result = validateChildProfile({
      nickname: '   ',
      avatarId: 'sprout-flower',
      ageBand: 'early',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.field === 'nickname')).toBe(true);
    }
  });

  it('rejects a nickname longer than 24 characters', () => {
    const result = validateChildProfile({
      nickname: 'a'.repeat(25),
      avatarId: 'sprout-flower',
      ageBand: 'early',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.field === 'nickname')).toBe(true);
    }
  });

  it('accepts a nickname of exactly 24 characters', () => {
    const result = validateChildProfile({
      nickname: 'a'.repeat(24),
      avatarId: 'sprout-flower',
      ageBand: 'early',
    });
    expect(result.ok).toBe(true);
  });

  it('rejects an unknown avatar id', () => {
    const result = validateChildProfile({
      nickname: 'Mia',
      avatarId: 'not-an-avatar',
      ageBand: 'early',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.field === 'avatarId')).toBe(true);
    }
  });

  it('rejects an unknown age band', () => {
    const result = validateChildProfile({
      nickname: 'Mia',
      avatarId: 'sprout-flower',
      ageBand: 'toddler',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.field === 'ageBand')).toBe(true);
    }
  });

  it('collects multiple field errors together', () => {
    const result = validateChildProfile({ nickname: '', avatarId: 'nope', ageBand: 'nope' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const fields = result.errors.map((e) => e.field).sort();
      expect(fields).toEqual(['ageBand', 'avatarId', 'nickname']);
    }
  });
});

describe('child cap', () => {
  it('allows adding while below the three-profile cap', () => {
    expect(canAddChild(0)).toBe(true);
    expect(canAddChild(2)).toBe(true);
  });

  it('blocks adding a fourth profile', () => {
    expect(canAddChild(3)).toBe(false);
  });
});
