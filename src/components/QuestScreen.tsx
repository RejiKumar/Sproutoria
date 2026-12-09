import { BackControl } from '@/design-system/BackControl';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { EmptyState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { useActiveChild } from '@/parents';
import type { QuestDefinition } from '@/data/model/content';
import { useQuestStore } from '@/quest';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

/**
 * The quest list a child sees. Real-world quests are the one place Sproutoria deliberately reaches
 * outside the screen: a quest is a task done in the real world, and the app only records that the
 * child says it is done. Nothing here can grant a reward — "I did it" moves the quest to
 * `awaiting-confirmation`, and only a parent's confirmation (in the parent area) credits it.
 */
export function QuestScreen({ onBack }: { onBack: () => void }) {
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const questsByChild = useQuestStore(useShallow((state) => state.byChild));
  const requestQuestDone = useQuestStore((state) => state.requestQuestDone);

  const pack = contentPack.data;
  if (!activeChildId || !pack) {
    return (
      <Screen>
        <EmptyState
          title="No sprout yet"
          message="Choose or add a child profile to see real-world quests."
          actionLabel="Go back"
          onAction={onBack}
        />
      </Screen>
    );
  }

  const books = questsByChild[activeChildId] ?? {};
  const availableQuests = (pack.quests ?? []).filter(
    (quest) => quest.scope !== 'family' || books[quest.id]?.state === 'proposed',
  );

  if (availableQuests.length === 0) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.content}>
          <Text variant="heading">Quests</Text>
          <EmptyState
            title="No quests yet"
            message="A quest is something to do in the real world. Come back when a grown-up sets one for you."
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackControl onPress={onBack} />
        <Text variant="heading">Quests</Text>
        <Text variant="caption" color="textMuted">
          A quest is something you go and do in the real world. A grown-up checks it before it
          counts.
        </Text>

        {availableQuests.map((quest) => (
          <QuestRow
            key={quest.id}
            quest={quest}
            state={books[quest.id]?.state}
            onDidIt={() => requestQuestDone(quest.id, quest.scope ?? 'child', activeChildId)}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

function QuestRow({
  quest,
  state,
  onDidIt,
}: {
  quest: QuestDefinition;
  state?: 'proposed' | 'awaiting-confirmation' | 'completed';
  onDidIt: () => void;
}) {
  // A quest is actionable while it has no record yet (any scope) or once a parent has proposed it
  // to the child (family): both deserve the "I did it!" tap. Once the child reports it, only a
  // grown-up's check can move it, so the row becomes a status.
  const actionable = state === undefined || state === 'proposed';
  if (actionable) {
    return (
      <View style={styles.row}>
        <Text variant="label" testID={`quest-title-${quest.id}`}>
          {quest.title}
        </Text>
        <Text variant="caption" color="textMuted">
          {quest.task}
        </Text>
        <Button label="I did it!" accessibilityLabel={`Did it ${quest.title}`} onPress={onDidIt} />
      </View>
    );
  }

  const note =
    state === 'awaiting-confirmation'
      ? 'Waiting for a grown-up to check.'
      : 'Done — thank a grown-up for checking!';

  return (
    <View style={styles.row}>
      <Text variant="label">{quest.title}</Text>
      <Text variant="caption" color="textMuted">
        {quest.task}
      </Text>
      <View style={styles.statusCard}>
        <Text variant="caption" color={state === 'completed' ? 'primary' : 'textMuted'}>
          {note}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  row: {
    gap: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
  },
  statusCard: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: 8,
    padding: spacing.sm,
  },
});
