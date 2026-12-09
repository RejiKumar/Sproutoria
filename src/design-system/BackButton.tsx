import { StyleSheet, View } from 'react-native';

import { RoundControl } from '@/game-ui/GameTopBar';
import { useGoBack } from '@/navigation/useGoBack';
import { spacing } from '@/theme/spacing';

/** The round back control used on screens that have no game header of their own. */
export function BackButton() {
  const goBack = useGoBack();
  return (
    <View style={styles.wrap}>
      <RoundControl glyph="‹" label="Back" onPress={goBack} testID="screen-back" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', marginBottom: spacing.sm },
});
