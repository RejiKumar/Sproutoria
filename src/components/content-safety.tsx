import { StyleSheet, View } from 'react-native';

import { useContentPack } from '@/data';
import { reviewContentForChildSafety, type SafetyFinding } from '@/safety';
import { Text } from '@/design-system/Text';
import { spacing } from '@/theme/spacing';

function FindingRow({ finding }: { finding: SafetyFinding }) {
  return (
    <View style={styles.finding}>
      <Text variant="caption" color="textMuted">
        {finding.field}
      </Text>
      <Text variant="caption" color="danger">
        {finding.reason}
      </Text>
    </View>
  );
}

export function ContentSafetySummary() {
  const { data: pack } = useContentPack();

  if (!pack) {
    return null;
  }

  const review = reviewContentForChildSafety(pack);
  const summary = review.ok
    ? 'Passed — no concerns found.'
    : `${review.findings.length} ${review.findings.length === 1 ? 'finding' : 'findings'} to review.`;

  return (
    <View testID="content-safety" style={styles.section}>
      <Text variant="heading">Content safety</Text>
      <Text variant="caption" color={review.ok ? 'textMuted' : 'danger'}>
        {summary}
      </Text>
      <View style={styles.list}>
        {review.findings.slice(0, 5).map((finding) => (
          <FindingRow key={`${finding.field}-${finding.reason}`} finding={finding} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  list: { gap: spacing.xxs },
  finding: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
});
