import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ACTIVE_CHILD_STORAGE_KEY, useParentStore } from '@/parents/store';

describe('active child persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useParentStore.setState({ activeChildId: null });
  });

  it('saves the selected child so a restart cannot drop it', async () => {
    useParentStore.getState().setActiveChild('slot1');
    const saved = await AsyncStorage.getItem(ACTIVE_CHILD_STORAGE_KEY);
    expect(JSON.parse(saved!).state).toEqual({ activeChildId: 'slot1' });
  });

  it('restores the saved child', async () => {
    await AsyncStorage.setItem(
      ACTIVE_CHILD_STORAGE_KEY,
      JSON.stringify({ state: { activeChildId: 'slot2' }, version: 0 }),
    );
    await useParentStore.persist.rehydrate();
    expect(useParentStore.getState().activeChildId).toBe('slot2');
  });

  it('ignores a corrupt saved value', async () => {
    await AsyncStorage.setItem(
      ACTIVE_CHILD_STORAGE_KEY,
      JSON.stringify({ state: { activeChildId: 42 }, version: 0 }),
    );
    await useParentStore.persist.rehydrate();
    expect(useParentStore.getState().activeChildId).toBeNull();
  });
});
