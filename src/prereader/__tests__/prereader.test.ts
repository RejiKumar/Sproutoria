import { describe, expect, it } from '@jest/globals';

import { optionGlyph, spokenOption, usePreReaderStore } from '@/prereader';

describe('pre-reader helpers', () => {
  it('gives pictures for known words and pairs, none for unknown', () => {
    expect(optionGlyph('dog')).toBe('🐶');
    expect(optionGlyph('Red')).toBe('🔴');
    expect(optionGlyph('rose=red')).toBe('🌹 🔴');
    expect(optionGlyph('in the sky')).toBeNull();
    expect(optionGlyph('7')).toBeNull();
  });

  it('speaks pairs and hyphenated words naturally', () => {
    expect(spokenOption('rose=red')).toBe('rose and red');
    expect(spokenOption('watering-can=water')).toBe('watering can and water');
    expect(spokenOption('three')).toBe('three');
  });

  it('defaults off and toggles', () => {
    expect(usePreReaderStore.getState().enabled).toBe(false);
    usePreReaderStore.getState().setEnabled(true);
    expect(usePreReaderStore.getState().enabled).toBe(true);
    usePreReaderStore.getState().setEnabled(false);
  });
});
