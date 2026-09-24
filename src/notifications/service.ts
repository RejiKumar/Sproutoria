import type { NotificationRequest } from '@/notifications/policy';

export type NotificationPermission = 'granted' | 'denied' | 'unavailable';
export type ScheduleResult = 'scheduled' | 'unavailable';
export type CancelResult = 'cancelled' | 'unavailable';

export interface NotificationService {
  readonly available: boolean;
  requestPermission(): Promise<NotificationPermission>;
  schedule(request: NotificationRequest): Promise<ScheduleResult>;
  cancelAll(): Promise<CancelResult>;
}

export class NoopNotificationService implements NotificationService {
  readonly available = false;

  async requestPermission(): Promise<NotificationPermission> {
    return 'unavailable';
  }

  async schedule(_request: NotificationRequest): Promise<ScheduleResult> {
    return 'unavailable';
  }

  async cancelAll(): Promise<CancelResult> {
    return 'unavailable';
  }
}

export function createNotificationService(): NotificationService {
  if (process.env.EXPO_PUBLIC_NOTIFICATIONS_ENABLED === 'true') {
    // Real local scheduling / FCM push requires a native module + credentialed
    // release; it is added behind this seam in a later, credentials-gated release.
  }
  return new NoopNotificationService();
}

let activeService: NotificationService = createNotificationService();

export function getNotificationService(): NotificationService {
  return activeService;
}

export function setNotificationServiceForTesting(service: NotificationService | null): void {
  activeService = service ?? createNotificationService();
}
