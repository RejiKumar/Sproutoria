import { BackControl } from '@/design-system/BackControl';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { EmptyState } from '@/components/state-views';
import { useCreationStore } from '@/creation';
import {
  CREATION_INPUT_MAX,
  CREATION_TITLE_MAX,
  CREATION_KINDS,
  type CreationKind,
} from '@/creation';
import { useContentPack } from '@/data';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { useActiveChild } from '@/parents';
import { levelHasBeenPlayed } from '@/progression';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

const KIND_LABELS: Record<CreationKind, string> = {
  story: 'Story',
  picture: 'Picture',
  song: 'Song',
};

/**
 * The Wonder Workshop: the child makes something of their own, anchored to a level they have
 * actually played, and it is saved on-device. There is deliberately no network call — a creation is
 * the child's record, not an upload — and no model: what they type is theirs and stays on the device.
 */
export function WorkshopScreen({ onDone }: { onDone?: () => void }) {
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const saveCreation = useCreationStore((state) => state.saveCreation);

  const [kind, setKind] = useState<CreationKind>('story');
  const [levelId, setLevelId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [input, setInput] = useState('');

  if (contentPack.isPending) {
    return (
      <Screen>
        <Text variant="caption" color="textMuted">
          Loading the workshop…
        </Text>
      </Screen>
    );
  }

  const pack = contentPack.data;
  if (!activeChildId || !pack) {
    return (
      <Screen>
        <EmptyState
          title={contentPack.isError ? 'Workshop unavailable' : 'No sprout yet'}
          message={
            contentPack.isError
              ? 'The workshop could not load right now. Try again in a moment.'
              : 'Choose or add a child profile to make something in the Wonder Workshop.'
          }
          actionLabel={onDone ? 'Go back' : undefined}
          onAction={onDone}
        />
      </Screen>
    );
  }

  const playedLevels = pack.levels.filter((level) =>
    levelHasBeenPlayed(progress, level.gameId, level.id),
  );
  const selected = playedLevels.find((level) => level.id === levelId) ?? null;
  const canSave = selected !== null && title.trim().length > 0 && input.trim().length > 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {onDone ? <BackControl onPress={onDone} /> : null}
        <Text variant="heading">Wonder Workshop</Text>
        <Text variant="caption" color="textMuted">
          Make something of your own. It stays on your device.
        </Text>

        {playedLevels.length === 0 ? (
          <EmptyState
            title="Play first"
            message="Finish a level, then come back to make something from it."
            actionLabel={onDone ? 'Go back' : undefined}
            onAction={onDone}
          />
        ) : (
          <>
            <Text variant="label" color="textMuted">
              What are you making?
            </Text>
            <View style={styles.kindRow}>
              {CREATION_KINDS.map((candidate) => (
                <Button
                  key={candidate}
                  label={KIND_LABELS[candidate]}
                  variant={kind === candidate ? 'primary' : 'secondary'}
                  onPress={() => setKind(candidate)}
                />
              ))}
            </View>

            <Text variant="label" color="textMuted">
              Made after
            </Text>
            {playedLevels.map((level) => {
              const game = pack.games.find((entry) => entry.id === level.gameId);
              return (
                <Button
                  key={level.id}
                  label={`${game?.name ?? level.gameId} — level ${level.order}`}
                  variant={level.id === levelId ? 'primary' : 'secondary'}
                  onPress={() => setLevelId(level.id)}
                />
              );
            })}

            <Text variant="label" color="textMuted">
              Give it a name
            </Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              maxLength={CREATION_TITLE_MAX}
              placeholder="My invention"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Creation title"
              testID="workshop-title"
            />

            <Text variant="label" color="textMuted">
              {KIND_LABELS[kind]} it
            </Text>
            <TextInput
              style={[styles.input, styles.inputTall]}
              value={input}
              onChangeText={setInput}
              maxLength={CREATION_INPUT_MAX}
              multiline
              placeholder="Tell your story, describe your picture, or hum your song."
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Creation words"
              testID="workshop-input"
            />

            <Button
              label="Save it"
              disabled={!canSave}
              accessibilityLabel="Save creation"
              onPress={() => {
                if (!selected) {
                  return;
                }
                saveCreation({
                  childId: activeChildId,
                  kind,
                  packName: pack.meta.packName,
                  levelId: selected.id,
                  gameId: selected.gameId,
                  title: title.trim(),
                  input: input.trim(),
                });
                onDone?.();
              }}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  kindRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  inputTall: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
});
