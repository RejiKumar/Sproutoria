import { useAuth, useAuthActions } from '@/auth';
import { RoundControl } from '@/game-ui/GameTopBar';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme/spacing';

/**
 * Sign-out control pinned to the top right of every screen while signed in, on the same line as
 * the round back control.
 */
export function SignOutButton() {
  const { isSignedIn } = useAuth();

  return isSignedIn ? <SignOutControl /> : null;
}

function SignOutControl() {
  const { signOut } = useAuthActions();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <RoundControl
        glyph="🚪"
        label="Sign out"
        onPress={() => void signOut()}
        testID="sign-out-icon"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, right: spacing.md, zIndex: 50, elevation: 6 },
});
