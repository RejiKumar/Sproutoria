import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth, useAuthActions, useGoogleSignInFlow } from '@/auth';

type Mode = 'signIn' | 'signUp';

export default function SignInScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { signIn, signUp, signInWithGoogle, clearError } = useAuthActions();
  const { flow, configured: googleConfigured } = useGoogleSignInFlow();

  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function switchMode(next: Mode) {
    setMode(next);
    clearError();
  }

  async function onSubmit() {
    const ok = mode === 'signIn' ? await signIn(email, password) : await signUp(email, password);
    if (ok) {
      router.replace('/parent');
    }
  }

  async function onGoogle() {
    if (!flow) {
      return;
    }
    const ok = await signInWithGoogle(flow);
    if (ok) {
      router.replace('/parent');
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>WonderSprout Parent</Text>
        <Text style={styles.subtitle}>Sign in to manage child profiles.</Text>

        <View style={styles.switcher}>
          {(['signIn', 'signUp'] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="button"
              style={[styles.segment, mode === m && styles.segmentActive]}
              onPress={() => switchMode(m)}
            >
              <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>
                {m === 'signIn' ? 'Sign in' : 'Create account'}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Email"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          autoCapitalize="none"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {auth.error ? <Text style={styles.error}>{auth.error.message}</Text> : null}

        <Pressable
          accessibilityRole="button"
          style={[styles.button, auth.pending && styles.buttonDisabled]}
          disabled={auth.pending}
          onPress={onSubmit}
        >
          {auth.pending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              {mode === 'signIn' ? 'Sign in' : 'Create account'}
            </Text>
          )}
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          accessibilityRole="button"
          style={[styles.button, styles.googleButton, !googleConfigured && styles.buttonDisabled]}
          disabled={!googleConfigured || auth.pending || !flow}
          onPress={onGoogle}
        >
          {auth.pending ? (
            <ActivityIndicator color="#222" />
          ) : googleConfigured ? (
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          ) : (
            <Text style={styles.googleButtonText}>Google sign-in unavailable (not configured)</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 14, opacity: 0.7 },
  switcher: {
    flexDirection: 'row',
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DDE3E0',
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: '#3FA66B' },
  segmentText: { fontSize: 14, fontWeight: '600', color: '#3A4A42' },
  segmentTextActive: { color: '#FFFFFF' },
  input: {
    borderWidth: 1,
    borderColor: '#C7D1CB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: { color: '#B3261E', fontSize: 13 },
  button: {
    backgroundColor: '#3FA66B',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#E4E9E6', marginVertical: 8 },
  googleButton: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C7D1CB' },
  googleButtonText: { color: '#222', fontSize: 16, fontWeight: '600' },
});
