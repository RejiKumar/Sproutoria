import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { defaultNotificationPreferences } from '@/notifications/preferences';
import {
  NOTIFICATIONS_STORAGE_KEY,
  selectNotificationPreferences,
  useNotificationStore,
} from '@/notifications/store';

describe('useNotificationStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await useNotificationStore.persist.rehydrate();
    useNotificationStore.setState({ preferences: { ...defaultNotificationPreferences } });
  });

  it('starts with off defaults', () => {
    expect(selectNotificationPreferences(useNotificationStore.getState())).toEqual(
      defaultNotificationPreferences,
    );
  });

  it('applies preference actions and persists them', async () => {
    useNotificationStore.getState().setEnabled(true);
    useNotificationStore.getState().setWeeklySummaryDay(3);
    useNotificationStore.getState().setWeeklySummaryTime('07:30');

    expect(selectNotificationPreferences(useNotificationStore.getState())).toEqual({
      enabled: true,
      weeklySummaryDay: 3,
      weeklySummaryTime: '07:30',
    });

    const raw = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const parsed = JSON.parse(raw ?? '{}') as {
      state?: { preferences?: Record<string, unknown> };
    };
    expect(parsed.state?.preferences?.enabled).toBe(true);
    expect(parsed.state?.preferences?.weeklySummaryDay).toBe(3);
    expect(parsed.state?.preferences?.weeklySummaryTime).toBe('07:30');
  });

  it('normalizes malformed persisted state on rehydration', async () => {
    useNotificationStore.setState({
      preferences: { ...defaultNotificationPreferences, enabled: true },
    });
    await AsyncStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify({
        state: {
          preferences: { enabled: 'yes', weeklySummaryDay: 9, weeklySummaryTime: 'noon' },
        },
        version: 0,
      }),
    );
    await useNotificationStore.persist.rehydrate();
    expect(selectNotificationPreferences(useNotificationStore.getState())).toEqual(
      defaultNotificationPreferences,
    );
  });
});
