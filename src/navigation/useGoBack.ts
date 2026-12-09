import { useRouter } from 'expo-router';
import { useCallback } from 'react';

/**
 * Back that always lands somewhere. `router.back()` does nothing when there is no history (a deep
 * link, a restored screen), which would strand a child on a screen with a dead back button; in that
 * case go to the world instead.
 */
export function useGoBack(): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (typeof router.canGoBack === 'function' && !router.canGoBack()) {
      router.replace('/world');
      return;
    }
    router.back();
  }, [router]);
}
