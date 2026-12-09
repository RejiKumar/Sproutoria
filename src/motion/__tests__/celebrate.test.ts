import { describe, expect, it } from '@jest/globals';

import { buildCelebrationPlan } from '@/motion/celebrate';

const base = {
  gameName: 'Counting',
  score: 100,
  accuracy: 0.8,
  rewarded: [{ name: 'Sticker' }],
  reduceMotion: false,
};

describe('buildCelebrationPlan', () => {
  it('bursts when rewards are declared and motion is enabled', () => {
    const plan = buildCelebrationPlan(base);
    expect(plan.burst).toBe(true);
    expect(plan.gameName).toBe('Counting');
    expect(plan.accuracyPercent).toBe(80);
    expect(plan.rewardedNames).toEqual(['Sticker']);
  });

  it('never bursts when reduce motion is on', () => {
    const plan = buildCelebrationPlan({ ...base, reduceMotion: true });
    expect(plan.burst).toBe(false);
    expect(plan.rewardedNames).toEqual(['Sticker']);
  });

  it('never bursts when no rewards are earned', () => {
    const plan = buildCelebrationPlan({ ...base, rewarded: [] });
    expect(plan.burst).toBe(false);
    expect(plan.rewardedNames).toEqual([]);
  });

  it('maps accuracy to star counts', () => {
    expect(buildCelebrationPlan({ ...base, accuracy: 0.95 }).starCount).toBe(3);
    expect(buildCelebrationPlan({ ...base, accuracy: 0.6 }).starCount).toBe(2);
    expect(buildCelebrationPlan({ ...base, accuracy: 0.1 }).starCount).toBe(1);
    expect(buildCelebrationPlan({ ...base, accuracy: 0 }).starCount).toBe(0);
  });

  it('rounds the accuracy percentage', () => {
    expect(buildCelebrationPlan({ ...base, accuracy: 0.666 }).accuracyPercent).toBe(67);
    expect(buildCelebrationPlan({ ...base, accuracy: 0.992 }).accuracyPercent).toBe(99);
  });
});
