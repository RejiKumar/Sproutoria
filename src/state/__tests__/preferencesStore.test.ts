import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyPreferences } from '@/child';
import {
  selectPreferences,
  selectSelectedWorldId,
  STORAGE_KEY,
  usePreferencesStore,
} from '@/state/preferencesStore';

describe('usePreferencesStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await usePreferencesStore.persist.rehydrate();
    usePreferencesStore.setState({ preferencesByChild: {} });
  });

  it('starts with no preferences', () => {
    const state = usePreferencesStore.getState();
    expect(selectPreferences(state, 'slot0')).toEqual(emptyPreferences());
    expect(selectPreferences(state, null)).toEqual(emptyPreferences());
    expect(selectSelectedWorldId(state, 'slot0')).toBeNull();
  });

  it('sets a selected world for one child only and persists it', async () => {
    usePreferencesStore.getState().setSelectedWorld('slot0', 'world-meadow');
    usePreferencesStore.getState().setSelectedWorld('slot1', 'world-pond');
    const state = usePreferencesStore.getState();
    expect(selectSelectedWorldId(state, 'slot0')).toBe('world-meadow');
    expect(selectSelectedWorldId(state, 'slot1')).toBe('world-pond');

    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw ?? '{}') as {
      state?: { preferencesByChild?: Record<string, { selectedWorldId: unknown }> };
    };
    expect(parsed.state?.preferencesByChild?.['slot0']?.selectedWorldId).toBe('world-meadow');
  });

  it('clears a selection when set to null', () => {
    usePreferencesStore.getState().setSelectedWorld('slot0', 'world-meadow');
    usePreferencesStore.getState().setSelectedWorld('slot0', null);
    expect(selectSelectedWorldId(usePreferencesStore.getState(), 'slot0')).toBeNull();
  });

  it('normalizes malformed persisted preferences on rehydration', async () => {
    usePreferencesStore.setState({ preferencesByChild: {} });
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: { preferencesByChild: { slot0: { selectedWorldId: 42 } } },
        version: 0,
      }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(selectPreferences(usePreferencesStore.getState(), 'slot0')).toEqual(emptyPreferences());
  });
});
