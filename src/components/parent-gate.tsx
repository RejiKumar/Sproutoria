import { type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/hooks';

function GateLoading() {
  return (
    <View style={styles.center}>
      <Text style={styles.note}>Loading…</Text>
    </View>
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
      <View style={styles.center}>
        <Text style={styles.title}>WonderSprout</Text>
        <Text style={styles.note}>This area is for parents.</Text>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => router.push('/sign-in')}
        >
          <Text style={styles.buttonText}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  note: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#3FA66B',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
