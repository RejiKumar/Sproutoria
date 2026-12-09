import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { useContentPack } from '@/data';
import type { QuestDefinition } from '@/data/model/content';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { useQuestStore } from '@/quest';
import { useChildProfiles } from '@/parents';
import { spacing } from '@/theme/spacing';

/**
 * The parent's half of the quest lifecycle — confirmation is parent-only and is the sole path to a
 * quest's rewards. A quest the child marked done appears here as `awaiting-confirmation`; confirming
 * it credits the declared rewards through the quest store, which turns on progression's idempotency so
 * a second tap can never grant them again. Family quests start here too: a parent proposes one, the
 * child does it, and it comes back for the same confirmation.
 */
export function ParentQuests() {
  const { data: children = [], isLoading } = useChildProfiles();
  const { data: pack } = useContentPack();
  const questsByChild = useQuestStore(useShallow((state) => state.byChild));
  const confirmRequest = useQuestStore((state) => state.confirmRequest);
  const proposeFamily = useQuestStore((state) => state.proposeFamily);

  if (isLoading || !pack) {
    return null;
  }

  const quests = pack.quests ?? [];
  if (quests.length === 0) {
    return null;
  }

  return (
    <View style={styles.dashboard} testID="parent-quests">
      <Text variant="heading">Quests</Text>
      <Text variant="caption" color="textMuted">
        A quest only counts once you confirm it. Family quests are started from here too.
      </Text>

      {children.length === 0 ? (
        <Text variant="caption" color="textMuted" style={styles.empty}>
          Add a child profile to confirm their quests.
        </Text>
      ) : (
        children.map((child) => {
          const books = questsByChild[child.childId] ?? {};
          const pending = quests.filter(
            (quest) => books[quest.id]?.state === 'awaiting-confirmation',
          );
          const family = quests.filter(
            (quest) => quest.scope === 'family' && books[quest.id] === undefined,
          );
          return (
            <View key={child.childId} style={styles.group}>
              <Text variant="label">{child.nickname}</Text>
              {pending.length === 0 && family.length === 0 ? (
                <Text variant="caption" color="textMuted" style={styles.empty}>
                  No quests waiting for {child.nickname}.
                </Text>
              ) : null}
              {pending.map((quest) => (
                <QuestPendingRow
                  key={quest.id}
                  quest={quest}
                  onConfirm={() => confirmRequest(quest.id, child.childId, quest.rewardIds)}
                />
              ))}
              {family.map((quest) => (
                <QuestFamilyRow
                  key={quest.id}
                  quest={quest}
                  onPropose={() => proposeFamily(quest.id, child.childId)}
                />
              ))}
            </View>
          );
        })
      )}
    </View>
  );
}

function QuestPendingRow({ quest, onConfirm }: { quest: QuestDefinition; onConfirm: () => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowInfo}>
        <Text variant="label">{quest.title}</Text>
        <Text variant="caption" color="textMuted">
          {quest.task}
        </Text>
      </View>
      <Button
        label="Confirm"
        variant="secondary"
        accessibilityLabel={`Confirm quest ${quest.title}`}
        onPress={onConfirm}
      />
    </View>
  );
}

function QuestFamilyRow({ quest, onPropose }: { quest: QuestDefinition; onPropose: () => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowInfo}>
        <Text variant="label">{quest.title}</Text>
        <Text variant="caption" color="textMuted">
          {quest.task}
        </Text>
      </View>
      <Button
        label="Propose"
        variant="secondary"
        accessibilityLabel={`Propose family quest ${quest.title}`}
        onPress={onPropose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dashboard: { gap: spacing.sm },
  group: { gap: spacing.xxs, marginTop: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  rowInfo: { flex: 1, gap: spacing.xxs },
  empty: { fontStyle: 'italic' },
});
