import { BackButton } from '@/design-system/BackButton';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useAuth, useAuthActions, useGoogleSignInFlow } from '@/auth';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { brand } from '@/theme/brand';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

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
    <Screen style={styles.container}>
      <BackButton />
      <Text variant="title">{`${brand.name} Parent`}</Text>
      <Text variant="caption" color="textMuted">
        Sign in to manage child profiles.
      </Text>

      <View style={styles.switcher}>
        {(['signIn', 'signUp'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            style={[styles.segment, mode === m && styles.segmentActive]}
            onPress={() => switchMode(m)}
          >
            <Text
              variant="label"
              color={mode === m ? 'textOnBrand' : 'text'}
              style={styles.segmentText}
            >
              {m === 'signIn' ? 'Sign in' : 'Create account'}
            </Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {auth.error ? (
        <Text variant="caption" color="danger">
          {auth.error.message}
        </Text>
      ) : null}

      <Button
        label={mode === 'signIn' ? 'Sign in' : 'Create account'}
        loading={auth.pending}
        onPress={onSubmit}
      />

      <View style={styles.divider} />

      <Pressable
        accessibilityRole="button"
        style={[styles.googleButton, !googleConfigured && styles.googleDisabled]}
        disabled={!googleConfigured || auth.pending || !flow}
        onPress={onGoogle}
      >
        {auth.pending ? (
          <Text variant="label" color="textInverse">
            …
          </Text>
        ) : googleConfigured ? (
          <Text variant="label" color="textInverse">
            Continue with Google
          </Text>
        ) : (
          <Text variant="label" color="textMuted">
            Google sign-in unavailable (not configured)
          </Text>
        )}
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    gap: spacing.sm,
  },
  switcher: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: {
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surfaceMuted,
  },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  googleButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  googleDisabled: { opacity: 0.55 },
});
