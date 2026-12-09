import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deleteParentAccount, type DeleteAccountResult } from '@/account/deleteAccount';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { spacing } from '@/theme/spacing';

const MESSAGES: Record<DeleteAccountResult, string> = {
  deleted: 'Your account and data were deleted. Close and reopen the app.',
  'deleted-local-remains':
    'Your account and cloud data were deleted. To clear this device too, uninstall the app.',
  'sign-in-again': 'For your security, sign out, sign in again, then delete your account.',
  failed: 'Your account could not be deleted. Check your connection and try again.',
};

export function DeleteAccount({
  remove = deleteParentAccount,
}: {
  remove?: typeof deleteParentAccount;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    const result = await remove();
    setBusy(false);
    setConfirming(false);
    setMessage(MESSAGES[result]);
  }

  return (
    <View style={styles.section} testID="delete-account">
      <Text variant="heading">Delete account</Text>
      <Text variant="caption" color="textMuted">
        Permanently removes your parent account, your children&apos;s profiles and their progress.
        This cannot be undone.
      </Text>
      {confirming ? (
        <>
          <Button
            label="Keep my account"
            variant="secondary"
            onPress={() => setConfirming(false)}
          />
          <Button label="Yes, delete everything" loading={busy} onPress={() => void run()} />
        </>
      ) : (
        <Button label="Delete my account" variant="secondary" onPress={() => setConfirming(true)} />
      )}
      {message ? (
        <Text variant="caption" color="textMuted" testID="delete-account-message">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
