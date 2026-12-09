import { type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/hooks';
import { BackButton } from '@/design-system/BackButton';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { brand } from '@/theme/brand';
import { spacing } from '@/theme/spacing';

function GateLoading() {
  return (
    <Screen>
      <BackButton />
      <View style={styles.center}>
        <Text variant="caption" color="textMuted">
          Loading…
        </Text>
      </View>
    </Screen>
  );
}

export function ParentGate({ children }: PropsWithChildren) {
  const auth = useAuth();
  const router = useRouter();

  if (auth.status === 'loading') {
    return <GateLoading />;
  }

  if (!auth.isSignedIn) {
    return (
      <Screen>
        <BackButton />
        <View style={styles.center}>
          <Text variant="title">{brand.name}</Text>
          <Text variant="caption" color="textMuted" style={styles.centered}>
            This area is for parents.
          </Text>
          <Button label="Sign in" onPress={() => router.push('/sign-in')} />
        </View>
      </Screen>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  centered: {
    textAlign: 'center',
  },
});
