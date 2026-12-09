import { StyleSheet, View } from 'react-native';

import { RoundControl } from '@/game-ui/GameTopBar';
import { spacing } from '@/theme/spacing';

/** The round back control, wired to whatever the screen wants "back" to do. Router-free. */
export function BackControl({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.wrap}>
      <RoundControl glyph="‹" label="Back" onPress={onPress} testID="screen-back" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', marginBottom: spacing.sm },
});
