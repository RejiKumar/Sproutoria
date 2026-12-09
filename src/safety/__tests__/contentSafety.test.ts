import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import { reviewContentForChildSafety } from '@/safety/contentSafety';

function pack(overrides: Partial<ContentPack> = {}): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.1.0', packName: 'sprout', locale: 'en' },
    skills: [{ id: 'numeracy', key: 'numeracy', name: 'Numbers' }],
    worlds: [{ id: 'w1', name: 'Sprout Valley' }],
    games: [{ id: 'g1', kind: 'monster-count', name: 'Counting', skillIds: ['numeracy'] }],
    levels: [{ id: 'l1', gameId: 'g1', order: 1, questionIds: ['q1'] }],
    questions: [
      {
        id: 'q1',
        gameId: 'g1',
        levelId: 'l1',
        order: 1,
        kind: 'pick-one',
        prompt: 'How many apples?',
      },
    ],
    rewards: [{ id: 'r1', kind: 'badge', name: 'Star' }],
    characters: [{ id: 'c1', name: 'Sprout', emblem: '🌟' }],
    items: [{ id: 'i1', worldId: 'w1', kind: 'decor', name: 'Flower Pot' }],
    achievements: [],
    assets: [],
    ...overrides,
  };
}

describe('reviewContentForChildSafety', () => {
  it('passes a clean child-safe pack', () => {
    const review = reviewContentForChildSafety(pack());
    expect(review.ok).toBe(true);
    expect(review.findings).toEqual([]);
  });

  it('flags banned terms with their source field', () => {
    const dirty = pack();
    dirty.questions[0].prompt = 'How many apples can the monster weapon carry?';
    const review = reviewContentForChildSafety(dirty);
    expect(review.ok).toBe(false);
    expect(review.findings).toContainEqual(
      expect.objectContaining({ field: 'questions.q1.prompt', reason: 'banned-term' }),
    );
  });

  it('flags external URLs anywhere in child-facing text', () => {
    const dirty = pack();
    dirty.games[0].name = 'Treasure hunt www.example.com';
    const review = reviewContentForChildSafety(dirty);
    expect(review.findings).toContainEqual(
      expect.objectContaining({ field: 'games.g1.name', reason: 'url' }),
    );
  });

  it('flags monetization language in question options', () => {
    const dirty = pack();
    dirty.questions[0].options = ['Jump', 'Buy more coins at a discount'];
    const review = reviewContentForChildSafety(dirty);
    expect(review.findings).toContainEqual(
      expect.objectContaining({ field: 'questions.q1.options[1]', reason: 'monetization' }),
    );
  });

  it('does not flag benign words that merely share letters with terms', () => {
    const clean = pack();
    clean.characters[0].name = 'Playful Panda';
    clean.questions[0].prompt = 'Which balloon floats above the hill?';
    const review = reviewContentForChildSafety(clean);
    expect(review.ok).toBe(true);
    expect(review.findings).toEqual([]);
  });

  it('survives packs with missing optional sections', () => {
    const sparse = pack({ levels: [], questions: [], rewards: [], items: [], characters: [] });
    expect(reviewContentForChildSafety(sparse).ok).toBe(true);
  });

  it('reviews quest copy with the same rules and a stable field path', () => {
    const dirty = pack({
      quests: [
        {
          id: 'quest-bad',
          title: 'Sign up for a subscription to win',
          task: 'Visit https://example.com to collect your prize.',
          rewardIds: ['r1'],
        },
      ],
    });
    const review = reviewContentForChildSafety(dirty);
    expect(review.ok).toBe(false);
    expect(review.findings).toContainEqual(
      expect.objectContaining({ field: 'quests.quest-bad.title', reason: 'monetization' }),
    );
    expect(review.findings).toContainEqual(
      expect.objectContaining({ field: 'quests.quest-bad.task', reason: 'url' }),
    );
  });

  it('passes quest copy that stays inside the app’s world', () => {
    const safe = pack({
      quests: [
        {
          id: 'quest-read',
          title: 'Read to a grown-up',
          task: 'Read a book out loud for five whole minutes.',
          rewardIds: ['r1'],
        },
      ],
    });
    expect(reviewContentForChildSafety(safe).ok).toBe(true);
  });
});
