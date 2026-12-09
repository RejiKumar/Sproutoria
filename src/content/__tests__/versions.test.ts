import { describe, expect, it } from '@jest/globals';

import {
  bumpContentVersion,
  compareContentVersions,
  parseContentVersion,
} from '@/content/versions';

describe('parseContentVersion', () => {
  it('parses a three-segment version', () => {
    expect(parseContentVersion('1.2.3')).toEqual([1, 2, 3]);
  });

  it('treats absent or non-numeric segments as zero', () => {
    expect(parseContentVersion('2.0')).toEqual([2, 0, 0]);
    expect(parseContentVersion('garbage')).toEqual([0, 0, 0]);
    expect(parseContentVersion('2.x.1')).toEqual([2, 0, 1]);
  });
});

describe('compareContentVersions', () => {
  it('orders by major, then minor, then patch', () => {
    expect(compareContentVersions('1.2.3', '1.2.2')).toBe(1);
    expect(compareContentVersions('1.2.2', '1.2.3')).toBe(-1);
    expect(compareContentVersions('2.0.0', '1.9.9')).toBe(1);
    expect(compareContentVersions('1.9.9', '2.0.0')).toBe(-1);
    expect(compareContentVersions('1.3.0', '1.2.9')).toBe(1);
  });

  it('treats equal versions as equal including trailing zeros', () => {
    expect(compareContentVersions('1.2.3', '1.2.3')).toBe(0);
    expect(compareContentVersions('1.2', '1.2.0')).toBe(0);
  });

  it('handles malformed versions without throwing', () => {
    expect(compareContentVersions('0.3.0', 'bad')).toBe(1);
    expect(compareContentVersions('bad', '0.0.1')).toBe(-1);
  });
});

describe('bumpContentVersion', () => {
  it('bumps the patch segment', () => {
    expect(bumpContentVersion('0.3.0', 'patch')).toBe('0.3.1');
  });

  it('bumps the minor segment and resets patch', () => {
    expect(bumpContentVersion('0.3.5', 'minor')).toBe('0.4.0');
  });

  it('bumps the major segment and resets the rest', () => {
    expect(bumpContentVersion('0.3.5', 'major')).toBe('1.0.0');
  });
});
