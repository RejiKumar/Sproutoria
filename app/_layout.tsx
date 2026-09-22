import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { EnvBanner } from '@/components/env-banner';
import { queryClient } from '@/lib/queryClient';
import { useRootStore } from '@/state/rootStore';

export default function RootLayout() {
  const markBooted = useRootStore((s) => s.markBooted);
  useEffect(() => {
    markBooted();
  }, [markBooted]);

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }} />
      <EnvBanner />
      <StatusBar style="auto" />
    </QueryClientProvider>
  );
}
