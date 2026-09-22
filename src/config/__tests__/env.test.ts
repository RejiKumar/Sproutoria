import { describe, expect, it } from '@jest/globals';

import { envLabel, resolveAppEnvironment } from '@/config/env';

describe('resolveAppEnvironment', () => {
  it('resolves to qa when the value is undefined or empty', () => {
    expect(resolveAppEnvironment(undefined)).toBe('qa');
    expect(resolveAppEnvironment('')).toBe('qa');
  });

  it('resolves to qa for any unknown value (fail-safe)', () => {
    expect(resolveAppEnvironment('staging')).toBe('qa');
    expect(resolveAppEnvironment('whatever')).toBe('qa');
  });

  it('resolves to prod only when the value is exactly prod', () => {
    expect(resolveAppEnvironment('prod')).toBe('prod');
  });
});

describe('envLabel', () => {
  it('maps qa and prod to display labels', () => {
    expect(envLabel('qa')).toBe('QA');
    expect(envLabel('prod')).toBe('PROD');
  });
});
