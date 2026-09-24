import { afterEach, describe, expect, it, jest } from '@jest/globals';

import type { NotificationRequest } from '@/notifications/policy';
import {
  createNotificationService,
  getNotificationService,
  NoopNotificationService,
  setNotificationServiceForTesting,
  type NotificationService,
} from '@/notifications/service';

const REQUEST: NotificationRequest = {
  id: 'weekly-parent-summary',
  kind: 'weekly-parent-summary',
  title: 'Weekly progress summary',
  body: "Your child's weekly learning summary is ready.",
  data: { route: '/parent' },
};

function fakeAvailableService(): NotificationService {
  return {
    available: true,
    requestPermission: jest.fn(() => Promise.resolve('granted' as const)),
    schedule: jest.fn(() => Promise.resolve('scheduled' as const)),
    cancelAll: jest.fn(() => Promise.resolve('cancelled' as const)),
  };
}

describe('notification service', () => {
  afterEach(() => {
    setNotificationServiceForTesting(null);
    delete process.env.EXPO_PUBLIC_NOTIFICATIONS_ENABLED;
  });

  it('creates the inert noop service by default', async () => {
    const service = createNotificationService();
    expect(service).toBeInstanceOf(NoopNotificationService);
    expect(service.available).toBe(false);
    expect(await service.requestPermission()).toBe('unavailable');
    expect(await service.schedule(REQUEST)).toBe('unavailable');
    expect(await service.cancelAll()).toBe('unavailable');
  });

  it('stays inert even when the enable flag is set', async () => {
    process.env.EXPO_PUBLIC_NOTIFICATIONS_ENABLED = 'true';
    const service = createNotificationService();
    expect(service).toBeInstanceOf(NoopNotificationService);
    expect(service.available).toBe(false);
    expect(await service.schedule(REQUEST)).toBe('unavailable');
  });

  it('exposes the active service and resets through the testing seam', async () => {
    const fake = fakeAvailableService();
    setNotificationServiceForTesting(fake);
    expect(getNotificationService()).toBe(fake);
    expect(await fake.schedule(REQUEST)).toBe('scheduled');
    expect(await fake.cancelAll()).toBe('cancelled');

    setNotificationServiceForTesting(null);
    expect(getNotificationService()).toBeInstanceOf(NoopNotificationService);
  });
});
