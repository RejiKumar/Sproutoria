import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import type { ScrollView } from 'react-native';

/**
 * Tab screens stay mounted, so a child who scrolled WORLD, visited ME and came back would land
 * halfway down. Attach the returned ref to the screen's ScrollView and it returns to the top each
 * time the tab gains focus.
 */
export function useScrollToTopOnFocus() {
  const ref = useRef<ScrollView>(null);
  useFocusEffect(
    useCallback(() => {
      ref.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );
  return ref;
}
