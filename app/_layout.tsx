import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useAuthStore } from '@/auth';
import { TimeUpOverlay, useScreenTimeTracker } from '@/controls';
import { useLocalFirstBootstrap } from '@/db/bootstrap';
import { ReduceMotionProvider } from '@/motion/reduce-motion';
import { deferUntilIdle, markInteractionsIdle, markStartup } from '@/performance';
import { queryClient } from '@/lib/queryClient';
import { useRootStore } from '@/state/rootStore';

export default function RootLayout() {
  const markBooted = useRootStore((s) => s.markBooted);
  const initializeAuth = useAuthStore((s) => s.initialize);
  useLocalFirstBootstrap();
  useScreenTimeTracker();
  useEffect(() => {
    markStartup();
    deferUntilIdle(() => markInteractionsIdle());
    markBooted();
    const unsubscribe = initializeAuth();
    return unsubscribe;
  }, [markBooted, initializeAuth]);

  return (
    <ReduceMotionProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
          <Stack.Screen name="play/[gameId]" />
          <Stack.Screen name="review" />
          <Stack.Screen name="parent" />
          <Stack.Screen name="sign-in" />
        </Stack>
        <TimeUpOverlay />
        <StatusBar style="light" />
      </QueryClientProvider>
    </ReduceMotionProvider>
  );
}
