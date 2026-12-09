import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { validateAnimation } from '@/data/model/validate';
import { AnimatedVisual, describeAnimation } from '@/game-ui/AnimatedVisual';
import { MAX_ANIMATION_ITEMS, type QuestionAnimation } from '@/data/model/content';

describe('AnimatedVisual', () => {
  it('draws every item of a counting scene and describes it for screen readers', async () => {
    const animation: QuestionAnimation = { kind: 'pop-in', emoji: '🍎', count: 5 };
    await render(<AnimatedVisual animation={animation} />);
    expect(screen.getAllByText('🍎', { includeHiddenElements: true })).toHaveLength(5);
    expect(screen.getByLabelText('5 🍎 appear one at a time')).toBeTruthy();
  });

  it('draws a take-away scene with the full starting group', async () => {
    await render(
      <AnimatedVisual animation={{ kind: 'fly-away', emoji: '🎈', count: 7, away: 3 }} />,
    );
    expect(screen.getAllByText('🎈', { includeHiddenElements: true })).toHaveLength(7);
  });

  it('lights a pattern in order without revealing the answer', async () => {
    await render(
      <AnimatedVisual
        animation={{ kind: 'pulse-sequence', emoji: '🔴', sequence: ['🔴', '🔵', '🔴'] }}
      />,
    );
    expect(screen.getAllByText('🔴', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getAllByText('🔵', { includeHiddenElements: true })).toHaveLength(1);
  });

  it('never draws more than the stage can show', async () => {
    await render(<AnimatedVisual animation={{ kind: 'pop-in', emoji: '⭐', count: 500 }} />);
    expect(screen.getAllByText('⭐', { includeHiddenElements: true })).toHaveLength(
      MAX_ANIMATION_ITEMS,
    );
  });

  it('describes a bounce', () => {
    expect(describeAnimation({ kind: 'bounce', emoji: '🐸' })).toBe('A bouncing 🐸');
  });
});

describe('validateAnimation', () => {
  it('accepts well-formed scenes and the absence of one', () => {
    expect(validateAnimation('q', undefined)).toEqual([]);
    expect(validateAnimation('q', { kind: 'pop-in', emoji: '🍎', count: 4 })).toEqual([]);
    expect(validateAnimation('q', { kind: 'fly-away', emoji: '🍎', count: 6, away: 2 })).toEqual(
      [],
    );
    expect(
      validateAnimation('q', { kind: 'pulse-sequence', emoji: '🔴', sequence: ['🔴', '🔵'] }),
    ).toEqual([]);
  });

  it('rejects unknown kinds, bad counts, and over-large groups', () => {
    expect(validateAnimation('q', { kind: 'explode', emoji: '🍎' })).not.toEqual([]);
    expect(validateAnimation('q', { kind: 'pop-in', emoji: '' })).not.toEqual([]);
    expect(validateAnimation('q', { kind: 'pop-in', emoji: '🍎', count: 0 })).not.toEqual([]);
    expect(validateAnimation('q', { kind: 'pop-in', emoji: '🍎', count: 13 })).not.toEqual([]);
    expect(
      validateAnimation('q', { kind: 'fly-away', emoji: '🍎', count: 3, away: 5 }),
    ).not.toEqual([]);
    expect(validateAnimation('q', { kind: 'pulse-sequence', emoji: '🔴' })).not.toEqual([]);
    expect(validateAnimation('q', 'spin')).not.toEqual([]);
  });
});
