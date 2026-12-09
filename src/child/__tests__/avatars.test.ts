import { describe, expect, it } from '@jest/globals';

import { avatarMeta, AVATAR_META } from '@/child';
import { AVATAR_IDS } from '@/parents/types/profile';

describe('avatar metadata', () => {
  it('exposes one entry per curated avatar id', () => {
    expect(AVATAR_META.map((meta) => meta.id).sort()).toEqual([...AVATAR_IDS].sort());
  });

  it('gives every curated avatar a label and initial', () => {
    for (const meta of AVATAR_META) {
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.initial.length).toBe(1);
    }
  });

  it('resolves a known avatar id to its curated metadata', () => {
    expect(avatarMeta('sprout-flower')).toEqual({
      id: 'sprout-flower',
      label: 'Flower',
      initial: 'F',
    });
  });

  it('falls back to a safe label and initial for unknown ids', () => {
    expect(avatarMeta('sprout-unknown')).toEqual({
      id: 'sprout-flower',
      label: 'Buddy',
      initial: 'B',
    });
  });
});
