import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { isAnalyticsEnabledForBuild } from '@/analytics';
import { eraseLocalData, selectAnalyticsOptIn, usePrivacyStore, type EraseResult } from '@/privacy';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { spacing } from '@/theme/spacing';

const ERASE_MESSAGES: Record<Exclude<EraseResult, 'cancelled'>, string> = {
  erased: 'Local data erased.',
  unavailable: 'Erase unavailable.',
  failed: 'Erase failed. Nothing was removed.',
};

export function PrivacyCenter() {
  const { analyticsOptIn, setAnalyticsOptIn } = usePrivacyStore(
    useShallow((state) => ({
      analyticsOptIn: selectAnalyticsOptIn(state),
      setAnalyticsOptIn: state.setAnalyticsOptIn,
    })),
  );
  const [confirmingErase, setConfirmingErase] = useState(false);
  const [eraseMessage, setEraseMessage] = useState<string | null>(null);

  async function runErase() {
    setConfirmingErase(false);
    const result = await eraseLocalData(true);
    setEraseMessage(result === 'cancelled' ? null : ERASE_MESSAGES[result]);
  }

  return (
    <View testID="privacy-center" style={styles.section}>
      <Text variant="heading">Privacy</Text>
      <Text variant="caption" color="textMuted">
        Profiles, progress, and rewards live on this device.
      </Text>
      <Text variant="caption" color="textMuted">
        When signed in, child profiles sync only to your own parent account.
      </Text>
      <Text variant="caption" color="textMuted">
        Analytics start off and never include child data.
      </Text>

      <View style={styles.actions}>
        <Button
          label={analyticsOptIn ? 'Turn off usage analytics' : 'Turn on usage analytics'}
          variant="secondary"
          onPress={() => setAnalyticsOptIn(!analyticsOptIn)}
        />
      </View>
      {!isAnalyticsEnabledForBuild() ? (
        <Text
          variant="caption"
          color="textMuted"
        >{`Usage analytics won't be sent in this build.`}</Text>
      ) : null}

      <View style={styles.actions}>
        {confirmingErase ? (
          <View style={styles.actions}>
            <Button label="Cancel" variant="secondary" onPress={() => setConfirmingErase(false)} />
            <Button label="Erase everything" onPress={() => void runErase()} />
          </View>
        ) : (
          <Button
            label="Erase local data"
            variant="secondary"
            onPress={() => setConfirmingErase(true)}
          />
        )}
      </View>
      {eraseMessage ? (
        <Text variant="caption" color="textMuted">
          {eraseMessage}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
