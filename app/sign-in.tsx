import { BackButton } from '@/design-system/BackButton';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { useAuth, useAuthActions, useGoogleSignInFlow } from '@/auth';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { brand } from '@/theme/brand';
import { colors } from '@/theme/colors';
import { hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

type Mode = 'signIn' | 'signUp';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A text field with a label and, for passwords, a show/hide toggle. */
function Field({
  label,
  secure = false,
  value,
  onChangeText,
  placeholder,
  testID,
  onFocusField,
  ...rest
}: {
  label: string;
  secure?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  testID?: string;
  /** Reports the field's vertical position (inside the card) when it takes focus. */
  onFocusField?: (y: number) => void;
  autoComplete?: 'email' | 'password' | 'new-password';
  keyboardType?: 'email-address' | 'default';
  returnKeyType?: 'next' | 'done';
  onSubmitEditing?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const top = useRef(0);
  return (
    <View
      style={styles.field}
      onLayout={(event: LayoutChangeEvent) => {
        top.current = event.nativeEvent.layout.y;
      }}
    >
      <Text variant="label" color="textMuted">
        {label}
      </Text>
      <View style={styles.inputWrap}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={hexToRgba(palette.gameSnow, 0.45)}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secure && !visible}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => onFocusField?.(top.current)}
          accessibilityLabel={label}
          testID={testID}
          {...rest}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            hitSlop={8}
            onPress={() => setVisible((current) => !current)}
            style={styles.eye}
            testID={testID ? `${testID}-toggle` : undefined}
          >
            <Text variant="body" style={styles.eyeGlyph}>
              {visible ? '🙈' : '👁️'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export default function SignInScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { signIn, signUp, signInWithGoogle, clearError } = useAuthActions();
  const { flow, configured: googleConfigured } = useGoogleSignInFlow();

  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const cardTop = useRef(0);

  useEffect(() => {
    // Android edge-to-edge no longer resizes the window for the keyboard, so make room ourselves.
    const show = Keyboard.addListener('keyboardDidShow', (event) =>
      setKeyboardHeight(event.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function revealField(fieldTop: number) {
    // Wait a frame so the extra bottom padding exists before scrolling to it.
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, cardTop.current + fieldTop - 96),
        animated: true,
      });
    }, 120);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setFormError(null);
    clearError();
  }

  async function onSubmit() {
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('The password must be at least 6 characters.');
      return;
    }
    if (mode === 'signUp' && password !== confirm) {
      setFormError('The two passwords do not match.');
      return;
    }
    setFormError(null);
    const ok =
      mode === 'signIn' ? await signIn(trimmed, password) : await signUp(trimmed, password);
    if (ok) {
      router.replace('/parent');
    }
  }

  async function onGoogle() {
    if (!flow) {
      return;
    }
    setFormError(null);
    const ok = await signInWithGoogle(flow);
    if (ok) {
      router.replace('/parent');
    }
  }

  const errorMessage = formError ?? auth.error?.message ?? null;

  return (
    <Screen>
      <View style={styles.flex}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: spacing.xl + keyboardHeight },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <BackButton />
          </View>

          <View style={styles.header}>
            <Text variant="title" style={styles.centered}>{`${brand.name} Parent`}</Text>
            <Text variant="body" color="textMuted" style={styles.centered}>
              {mode === 'signIn'
                ? 'Sign in to manage child profiles.'
                : 'Create a parent account to manage child profiles.'}
            </Text>
          </View>

          <View
            style={styles.card}
            onLayout={(event: LayoutChangeEvent) => {
              cardTop.current = event.nativeEvent.layout.y;
            }}
          >
            <View style={styles.switcher}>
              {(['signIn', 'signUp'] as const).map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === m }}
                  style={[styles.segment, mode === m && styles.segmentActive]}
                  onPress={() => switchMode(m)}
                  testID={`auth-mode-${m}`}
                >
                  <Text
                    variant="label"
                    color={mode === m ? 'textOnBrand' : 'text'}
                    style={styles.centered}
                  >
                    {m === 'signIn' ? 'Sign in' : 'Create account'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Field
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              testID="auth-email"
              onFocusField={revealField}
            />
            <Field
              label="Password"
              placeholder={mode === 'signUp' ? 'At least 6 characters' : 'Your password'}
              secure
              value={password}
              onChangeText={setPassword}
              autoComplete={mode === 'signUp' ? 'new-password' : 'password'}
              returnKeyType={mode === 'signUp' ? 'next' : 'done'}
              onSubmitEditing={mode === 'signUp' ? undefined : onSubmit}
              testID="auth-password"
              onFocusField={revealField}
            />
            {mode === 'signUp' ? (
              <Field
                label="Confirm password"
                placeholder="Type it again"
                secure
                value={confirm}
                onChangeText={setConfirm}
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                testID="auth-confirm"
                onFocusField={revealField}
              />
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text variant="caption" color="danger" style={styles.errorText}>
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            <Button
              label={mode === 'signIn' ? 'Sign in' : 'Create account'}
              loading={auth.pending}
              onPress={onSubmit}
            />

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text variant="caption" color="textMuted">
                or
              </Text>
              <View style={styles.orLine} />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
              style={[styles.googleButton, !googleConfigured && styles.googleDisabled]}
              disabled={!googleConfigured || auth.pending || !flow}
              onPress={onGoogle}
              testID="auth-google"
            >
              <Text variant="label" style={styles.googleG}>
                G
              </Text>
              <Text variant="label" style={styles.googleLabel}>
                {googleConfigured ? 'Continue with Google' : 'Google sign-in unavailable'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  header: {
    gap: spacing.xxs,
    paddingTop: spacing.sm,
  },
  centered: { textAlign: 'center' },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.35),
    backgroundColor: hexToRgba(palette.gameNavyLight, 0.85),
  },
  switcher: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: hexToRgba(palette.gameAbyss, 0.6),
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: colors.primary },
  field: { gap: spacing.xxs },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: hexToRgba(palette.gameAbyss, 0.7),
  },
  input: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: palette.gameSnow,
  },
  eye: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeGlyph: { fontSize: 20, lineHeight: 28 },
  errorBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(palette.danger, 0.6),
    backgroundColor: hexToRgba(palette.danger, 0.12),
    padding: spacing.sm,
  },
  errorText: { lineHeight: 20 },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  googleButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: '#FFFFFF',
  },
  googleG: { color: '#4285F4', fontSize: 20, lineHeight: 26, fontWeight: '700' },
  googleLabel: { color: '#1F2937' },
  googleDisabled: { opacity: 0.5 },
});
