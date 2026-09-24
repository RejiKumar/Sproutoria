import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, userEvent } from '@testing-library/react-native';

import { ParentReminders } from '@/components/parent-reminders';
import { defaultNotificationPreferences } from '@/notifications/preferences';
import {
  setNotificationServiceForTesting,
  type NotificationService,
} from '@/notifications/service';
import { useNotificationStore } from '@/notifications/store';

function fakeAvailableService(): NotificationService {
  return {
    available: true,
    requestPermission: jest.fn(() => Promise.resolve('granted' as const)),
    schedule: jest.fn(() => Promise.resolve('scheduled' as const)),
    cancelAll: jest.fn(() => Promise.resolve('cancelled' as const)),
  };
}

describe('ParentReminders', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await useNotificationStore.persist.rehydrate();
    useNotificationStore.setState({ preferences: { ...defaultNotificationPreferences } });
    setNotificationServiceForTesting(null);
  });

  afterEach(() => {
    setNotificationServiceForTesting(null);
    useNotificationStore.setState({ preferences: { ...defaultNotificationPreferences } });
  });

  it('shows the unavailable note and no controls when billing-equivalent noop is active', async () => {
    await render(<ParentReminders />);
    expect(screen.getByText("Notifications aren't available in this build yet.")).toBeTruthy();
    expect(screen.queryByText('Turn on reminders')).toBeNull();
    expect(screen.queryByText('Turn off reminders')).toBeNull();
  });

  it('shows the toggle and, once enabled, day/time controls when a service is available', async () => {
    setNotificationServiceForTesting(fakeAvailableService());
    await render(<ParentReminders />);

    expect(screen.queryByText("Notifications aren't available in this build yet.")).toBeNull();
    expect(screen.getByText('Turn on reminders')).toBeTruthy();

    const user = userEvent.setup();
    await user.press(screen.getByText('Turn on reminders'));

    expect(screen.getByText('Turn off reminders')).toBeTruthy();
    expect(screen.getByText('Day')).toBeTruthy();
    expect(screen.getByText('Time')).toBeTruthy();
    expect(screen.getByLabelText('Weekday Wed')).toBeTruthy();
    expect(screen.getByLabelText('Hour 20:00')).toBeTruthy();
  });

  it('persists the chosen day and hour to the preference store', async () => {
    setNotificationServiceForTesting(fakeAvailableService());
    await render(<ParentReminders />);

    const user = userEvent.setup();
    await user.press(screen.getByText('Turn on reminders'));

    await user.press(screen.getByLabelText('Weekday Wed'));
    await user.press(screen.getByLabelText('Hour 20:00'));

    expect(useNotificationStore.getState().preferences).toEqual({
      enabled: true,
      weeklySummaryDay: 3,
      weeklySummaryTime: '20:00',
    });
  });

  it('toggles reminders back off', async () => {
    setNotificationServiceForTesting(fakeAvailableService());
    await render(<ParentReminders />);

    const user = userEvent.setup();
    await user.press(screen.getByText('Turn on reminders'));
    expect(screen.getByText('Turn off reminders')).toBeTruthy();

    await user.press(screen.getByText('Turn off reminders'));
    expect(screen.getByText('Turn on reminders')).toBeTruthy();
    expect(useNotificationStore.getState().preferences.enabled).toBe(false);
  });
});
