import { StyleSheet, View } from 'react-native';

import { CharacterSprite } from '@/character/Sprite';
import { Text } from '@/design-system/Text';
import { Float, Pop } from '@/motion';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import type { CharacterDefinition, ContentPack } from '@/data/model/content';

export interface SproutGuideProps {
  message: string;
  mascot: { character: CharacterDefinition; pack: ContentPack } | null;
  celebrating?: boolean;
  testID?: string;
}

/** Sprout (the child's chosen character) with a speech bubble. */
export function SproutGuide({ message, mascot, celebrating = false, testID }: SproutGuideProps) {
  return (
    <View style={styles.row} testID={testID}>
      <Float>
        <View style={styles.avatar}>
          {mascot ? (
            <CharacterSprite
              character={mascot.character}
              pack={mascot.pack}
              state={celebrating ? 'celebrate' : 'idle'}
              size={64}
            />
          ) : (
            <Text variant="title">🌱</Text>
          )}
        </View>
      </Float>
      <Pop retriggerId={message} style={styles.bubbleWrap}>
        <View style={styles.bubble} accessibilityRole="text">
          <Text variant="body" testID={testID ? `${testID}-message` : undefined}>
            {message}
          </Text>
        </View>
      </Pop>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  bubbleWrap: { flex: 1 },
  bubble: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.surfaceMuted,
  },
});
