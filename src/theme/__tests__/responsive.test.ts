import { describe, expect, it } from '@jest/globals';

import { BREAKPOINTS, breakpointFor, responsiveValue } from '@/theme/responsive';

describe('breakpointFor', () => {
  it('maps narrow widths to compact', () => {
    expect(breakpointFor(0)).toBe('compact');
    expect(breakpointFor(320)).toBe('compact');
    expect(breakpointFor(BREAKPOINTS.compact - 1)).toBe('compact');
  });

  it('maps mid widths to tablet', () => {
    expect(breakpointFor(BREAKPOINTS.compact)).toBe('tablet');
    expect(breakpointFor(600)).toBe('tablet');
    expect(breakpointFor(BREAKPOINTS.tablet - 1)).toBe('tablet');
  });

  it('maps wide widths to wide', () => {
    expect(breakpointFor(BREAKPOINTS.tablet)).toBe('wide');
    expect(breakpointFor(1024)).toBe('wide');
  });
});

describe('responsiveValue', () => {
  it('returns the default when no per-breakpoint value exists', () => {
    expect(responsiveValue('wide', { default: 24 })).toBe(24);
  });

  it('prefers the matching per-breakpoint value', () => {
    const options = { default: 24, at: { compact: 16, wide: 48 } };
    expect(responsiveValue('compact', options)).toBe(16);
    expect(responsiveValue('wide', options)).toBe(48);
    expect(responsiveValue('tablet', options)).toBe(24);
  });
});
