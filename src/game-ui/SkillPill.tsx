import { StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import type { SkillKey } from '@/data/model/content';
import { SKILL_COLOR, SKILL_GLYPH, SKILL_LABEL } from '@/game-ui/meta';
import { hexToRgba } from '@/theme/glow';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface SkillPillProps {
  skill: SkillKey;
  testID?: string;
}

export function SkillPill({ skill, testID }: SkillPillProps) {
  const color = SKILL_COLOR[skill];
  return (
    <View
      testID={testID}
      style={[
        styles.pill,
        { backgroundColor: hexToRgba(color, 0.16), borderColor: hexToRgba(color, 0.55) },
      ]}
    >
      <Text variant="caption" style={{ color }}>
        {SKILL_GLYPH[skill]} {SKILL_LABEL[skill]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
});
