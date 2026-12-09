import { describe, expect, it } from '@jest/globals';

import { clampCharacterState, CHARACTER_STATES } from '@/character/state';

describe('clampCharacterState', () => {
  it('keeps idle and celebrate', () => {
    expect(clampCharacterState('idle')).toBe('idle');
    expect(clampCharacterState('celebrate')).toBe('celebrate');
  });

  it('coerces unknown, blank, and null states to idle', () => {
    expect(clampCharacterState('hop')).toBe('idle');
    expect(clampCharacterState('')).toBe('idle');
    expect(clampCharacterState(null)).toBe('idle');
    expect(clampCharacterState(undefined)).toBe('idle');
  });

  it('exposes the allowed state names', () => {
    expect(CHARACTER_STATES).toEqual(['idle', 'celebrate']);
  });
});
