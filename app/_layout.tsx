import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useAuthStore } from '@/auth';
import { TimeUpOverlay, useScreenTimeTracker } from '@/controls';
import { useLocalFirstBootstrap } from '@/db/bootstrap';
import { ReduceMotionProvider } from '@/motion/reduce-motion';
import { deferUntilIdle, markInteractionsIdle, markStartup } from '@/performance';
import { queryClient } from '@/lib/queryClient';
import { useRootStore } from '@/state/rootStore';
import { SkyBackdrop } from '@/game-ui/SkyBackdrop';
import { colors } from '@/theme/colors';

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
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          {/* One backdrop for the whole app: a per-screen canvas repaints on every navigation, which
              shows as a blink. Screens and the navigator are transparent over it. */}
          <SkyBackdrop testID="app-backdrop" />
          <Stack
            screenOptions={{
              headerShown: false,
              // Screens are transparent over the shared backdrop, so a slide or fade would show the
              // previous screen through the new one. Switch instantly instead.
              animation: 'none',
              // Without this the navigator's default (white) theme background flashes between screens.
              contentStyle: { backgroundColor: 'transparent' },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
            <Stack.Screen name="play/[gameId]" />
            <Stack.Screen name="review" />
            <Stack.Screen name="parent" />
            <Stack.Screen name="sign-in" />
          </Stack>
          <TimeUpOverlay />
          <StatusBar style="light" />
        </View>
      </QueryClientProvider>
    </ReduceMotionProvider>
  );
}
