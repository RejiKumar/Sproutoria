import { afterEach, describe, expect, it, jest } from '@jest/globals';

import {
  createHapticsService,
  getHapticsService,
  NoopHapticsService,
  setHapticsServiceForTesting,
} from '@/haptics/service';
import type { HapticNotificationType, HapticStyle } from '@/haptics/service';

describe('haptics seam', () => {
  afterEach(() => {
    setHapticsServiceForTesting(null);
  });

  it('creates an inert service by default', () => {
    const service = createHapticsService();
    expect(service.available).toBe(false);
    expect(new NoopHapticsService().available).toBe(false);
  });

  it('resolves all haptic calls without throwing', async () => {
    const service = createHapticsService();
    await expect(service.notification('success')).resolves.toBeUndefined();
    await expect(service.notification('error')).resolves.toBeUndefined();
    await expect(service.impact('light')).resolves.toBeUndefined();
    await expect(service.selection()).resolves.toBeUndefined();
  });

  it('routes calls to the injected service', async () => {
    const service = {
      available: true,
      notification: jest.fn(async (_type: HapticNotificationType) => undefined),
      impact: jest.fn(async (_style: HapticStyle) => undefined),
      selection: jest.fn(async () => undefined),
    };
    setHapticsServiceForTesting(service);
    await getHapticsService().notification('success');
    await getHapticsService().impact('heavy');
    await getHapticsService().selection();
    expect(service.notification).toHaveBeenCalledWith('success');
    expect(service.impact).toHaveBeenCalledWith('heavy');
    expect(service.selection).toHaveBeenCalledTimes(1);
  });

  it('resets to the inert service after the test seam is cleared', async () => {
    setHapticsServiceForTesting({
      available: true,
      notification: jest.fn(async (_type: HapticNotificationType) => undefined),
      impact: jest.fn(async (_style: HapticStyle) => undefined),
      selection: jest.fn(async () => undefined),
    });
    setHapticsServiceForTesting(null);
    expect(getHapticsService().available).toBe(false);
    await expect(getHapticsService().notification('warning')).resolves.toBeUndefined();
  });
});
