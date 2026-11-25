import { describe, expect, it } from '@jest/globals';

import { dayPartFor, encouragementFor, greetingFor } from '@/character';

describe('Sprout guide copy', () => {
  it('maps hours to day parts', () => {
    expect(dayPartFor(8)).toBe('morning');
    expect(dayPartFor(13)).toBe('afternoon');
    expect(dayPartFor(20)).toBe('evening');
  });

  it('greets a new child by name and points to the first adventure', () => {
    const text = greetingFor({ nickname: 'Mia', hour: 9, totalStars: 0, gamesPlayed: 0 });
    expect(text).toContain('Good morning, Mia!');
    expect(text).toContain('first adventure');
  });

  it('mentions stars for a returning child, with correct plurals', () => {
    expect(greetingFor({ hour: 15, totalStars: 1, gamesPlayed: 2 })).toContain('1 star.');
    expect(greetingFor({ hour: 15, totalStars: 5, gamesPlayed: 2 })).toContain('5 stars.');
  });

  it('is deterministic per question', () => {
    expect(encouragementFor('q1')).toBe(encouragementFor('q1'));
    expect(encouragementFor('q1').length).toBeGreaterThan(0);
  });
});
