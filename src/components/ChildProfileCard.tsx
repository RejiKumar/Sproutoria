import { StyleSheet, View } from 'react-native';

import { characterForAvatar, CharacterSprite } from '@/character';
import { avatarMeta } from '@/child';
import { AvatarBadge } from '@/design-system/AvatarBadge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { Text } from '@/design-system/Text';
import type { ContentPack } from '@/data/model/content';
import { spacing } from '@/theme/spacing';

export interface ChildProfileCardProps {
  nickname: string;
  avatarId: string;
  ageBand: string;
  worldName: string | null;
  pack?: ContentPack | null;
  onStart?: () => void;
}

export function ChildProfileCard({
  nickname,
  avatarId,
  ageBand,
  worldName,
  pack,
  onStart,
}: ChildProfileCardProps) {
  const meta = avatarMeta(avatarId);
  const character = pack ? characterForAvatar(avatarId, pack.characters) : null;
  return (
    <Card>
      <View style={styles.row}>
        {character && pack ? (
          <CharacterSprite character={character} pack={pack} size={64} />
        ) : (
          <AvatarBadge emoji={meta.initial} id={avatarId} size={64} />
        )}
        <View style={styles.info}>
          <Text variant="title">Hi, {nickname}!</Text>
          <Text variant="label" color="textMuted">
            {meta.label} · {ageBand} age band
          </Text>
          <Text variant="caption" color="textMuted">
            {worldName ? `Your world: ${worldName}` : 'A world is on its way'}
          </Text>
        </View>
      </View>
      {onStart ? (
        <View style={styles.start}>
          <Button label="Start playing" onPress={onStart} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  info: { flex: 1, gap: spacing.xxs },
  start: { marginTop: spacing.md },
});
