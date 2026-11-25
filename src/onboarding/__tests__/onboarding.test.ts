import { beforeEach, describe, expect, it } from '@jest/globals';

import { isLastStep, ONBOARDING_STEPS, useOnboardingStore } from '@/onboarding';

describe('onboarding', () => {
  beforeEach(() => {
    useOnboardingStore.setState({ hydrated: true, completed: false });
  });

  it('has unique steps, each with speakable copy', () => {
    const ids = ONBOARDING_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const step of ONBOARDING_STEPS) {
      expect(step.message.length).toBeGreaterThan(10);
    }
  });

  it('knows the last step', () => {
    expect(isLastStep(0)).toBe(false);
    expect(isLastStep(ONBOARDING_STEPS.length - 1)).toBe(true);
  });

  it('completes and can be replayed', () => {
    useOnboardingStore.getState().complete();
    expect(useOnboardingStore.getState().completed).toBe(true);
    useOnboardingStore.getState().replay();
    expect(useOnboardingStore.getState().completed).toBe(false);
  });
});
