import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth, useAuthActions } from '@/auth';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';

/** A small sign-out icon pinned to the top right of every screen while signed in. */
export function SignOutButton() {
  const { isSignedIn } = useAuth();
  const { signOut } = useAuthActions();
  const insets = useSafeAreaInsets();

  if (!isSignedIn) {
    return null;
  }

  return (
    <Pressable
      onPress={() => void signOut()}
      accessibilityRole="button"
      accessibilityLabel="Sign out"
      hitSlop={8}
      style={[styles.button, { top: insets.top + 6 }]}
      testID="sign-out-icon"
    >
      <Text style={styles.icon}>⎋</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    zIndex: 50,
    elevation: 6,
  },
  icon: { fontSize: 18, color: colors.text },
});
