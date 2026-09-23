import { StyleSheet, Text as RNText, View } from 'react-native';

import { Card } from '@/design-system/Card';
import { Text } from '@/design-system/Text';
import { accentColor } from '@/theme/accent';
import { colors } from '@/theme/colors';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import type { WorldState, WorldTile } from '@/world';

export interface WorldMapProps {
  worldName: string;
  state: WorldState;
}

const TILE = 44;

export function WorldMap({ worldName, state }: WorldMapProps) {
  return (
    <View style={styles.stack}>
      <Text variant="heading">{worldName}</Text>
      <Text variant="caption" color="textMuted">
        {state.placedCount} of {state.totalCount} placed
      </Text>
      {state.zones.map((zone) => (
        <Card key={zone.zone}>
          <View style={styles.zoneBody}>
            <Text variant="label" color="textMuted" testID={`world-zone-${zone.zone}`}>
              {zone.zone}
            </Text>
            <View style={styles.tileRow}>
              {zone.items.map((tile) => (
                <WorldTileBadge key={tile.item.id} tile={tile} />
              ))}
            </View>
          </View>
        </Card>
      ))}
    </View>
  );
}

function WorldTileBadge({ tile }: { tile: WorldTile }) {
  const { item } = tile;
  const glyph = item.emblem ?? item.name.charAt(0).toUpperCase();
  const badgeStyle = tile.locked
    ? [styles.tile, styles.tileLocked]
    : [styles.tile, { backgroundColor: accentColor(item.id) }];
  return (
    <View
      testID={`world-tile-${item.id}`}
      accessibilityLabel={`${item.name}${tile.locked ? ' (locked)' : ''}`}
      style={styles.tileWrap}
    >
      <View style={badgeStyle}>
        <RNText style={[styles.glyph, tile.locked && styles.glyphLocked]}>{glyph}</RNText>
      </View>
      <Text variant="caption" color="textMuted" numberOfLines={1} style={styles.tileLabel}>
        {item.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    width: '100%',
    gap: spacing.sm,
  },
  zoneBody: {
    gap: spacing.xs,
  },
  tileRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tileWrap: {
    alignItems: 'center',
    width: TILE + spacing.sm,
    gap: spacing.xxs,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLocked: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  glyph: {
    color: palette.white,
    fontWeight: '700',
  },
  glyphLocked: {
    color: colors.textMuted,
  },
  tileLabel: {
    maxWidth: TILE + spacing.sm,
  },
});
