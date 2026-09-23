import { describe, expect, it } from '@jest/globals';

import { isOfflineError } from '@/components/state-views';

describe('isOfflineError', () => {
  it('is false for no error', () => {
    expect(isOfflineError(null)).toBe(false);
    expect(isOfflineError(undefined)).toBe(false);
    expect(isOfflineError('')).toBe(false);
  });

  it('matches connectivity-shaped Error messages', () => {
    expect(isOfflineError(new Error('Network request failed'))).toBe(true);
    expect(isOfflineError(new Error('Failed to fetch'))).toBe(true);
    expect(isOfflineError(new Error('The Internet connection appears to be offline.'))).toBe(true);
  });

  it('matches connectivity-shaped error codes', () => {
    const codeError = Object.assign(new Error('something'), { code: 'unavailable' });
    expect(isOfflineError(codeError)).toBe(true);
    const networkCode = Object.assign(new Error('boom'), { code: 'ERR_NETWORK' });
    expect(isOfflineError(networkCode)).toBe(true);
  });

  it('rejects server and validation errors', () => {
    expect(isOfflineError(new Error('permission-denied'))).toBe(false);
    expect(isOfflineError(new Error('invalid argument'))).toBe(false);
    expect(isOfflineError(new Error('boom'))).toBe(false);
    const notFound = Object.assign(new Error('missing'), { code: 'not-found' });
    expect(isOfflineError(notFound)).toBe(false);
  });
});
