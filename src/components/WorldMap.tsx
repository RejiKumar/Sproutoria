import { useMemo, useState } from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { Pop } from '@/motion/primitives';
import { accentColor } from '@/theme/accent';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import type { WorldState, WorldTile } from '@/world';

export interface WorldMapProps {
  worldName: string;
  state: WorldState;
}

const TILE = 46;
/** Wide enough for a whole word per line, so names like "Welcome Gateway" never split mid-word. */
const TILE_SLOT = 96;

const ZONE_EMOJI: Record<string, string> = {
  meadow: '🌿',
  garden: '🌻',
  pond: '🪷',
};

const ZONE_TONE: Record<string, string> = {
  meadow: colors.accentLeaf,
  garden: colors.accentSun,
  pond: colors.accentSky,
};

/**
 * Decorative glyphs never scale with the system font size: they are emoji or single letters with no
 * communicative text, and capping them keeps a fixed-size tile from clipping or overlapping when a
 * child selects the largest supported step.
 */
const GLYPH_MAX_FONT_SIZE = 1.3;

function unlockedIdSet(state: WorldState): Set<string> {
  return new Set(
    state.zones
      .flatMap((zone) => zone.items)
      .filter((tile) => !tile.locked)
      .map((tile) => tile.item.id),
  );
}

export function WorldMap({ worldName, state }: WorldMapProps) {
  const [unlockedOnMount] = useState(() => unlockedIdSet(state));

  const unlockedIds = useMemo(
    () =>
      state.zones
        .flatMap((zone) => zone.items)
        .filter((tile) => !tile.locked)
        .map((tile) => tile.item.id),
    [state],
  );

  const newPops = unlockedIds.filter((id) => !unlockedOnMount.has(id));

  return (
    <View style={styles.stack}>
      <View style={styles.dock}>
        <View style={styles.dockHeader}>
          <Text variant="heading">{worldName}</Text>
          <Text variant="caption" color="textMuted">
            {state.placedCount} of {state.totalCount} placed
          </Text>
        </View>
        {state.zones.map((zone) => {
          const tone = ZONE_TONE[zone.zone] ?? colors.accentGrape;
          return (
            <View
              key={zone.zone}
              testID={`world-zone-${zone.zone}`}
              style={[styles.zone, glowStyle({ color: tone, radius: 14, opacity: 0.16 })]}
            >
              <View style={[styles.zoneBanner, { borderColor: hexToRgba(tone, 0.5) }]}>
                <RNText
                  style={styles.zoneEmoji}
                  maxFontSizeMultiplier={GLYPH_MAX_FONT_SIZE}
                  testID={`world-zone-${zone.zone}-glyph`}
                >
                  {ZONE_EMOJI[zone.zone] ?? '🌍'}
                </RNText>
                <Text variant="label" style={{ color: tone }}>
                  {zone.zone}
                </Text>
              </View>
              <View style={styles.tileRow}>
                {zone.items.map((tile) => (
                  <WorldTileBadge
                    key={tile.item.id}
                    tile={tile}
                    tone={tone}
                    shouldPop={newPops.includes(tile.item.id)}
                  />
                ))}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function WorldTileBadge({
  tile,
  tone,
  shouldPop,
}: {
  tile: WorldTile;
  tone: string;
  shouldPop: boolean;
}) {
  const { item } = tile;
  const glyph = tile.locked ? '🔒' : (item.emblem ?? item.name.charAt(0).toUpperCase());
  return (
    <Pop active={shouldPop} retriggerId={item.id} style={styles.tileWrap}>
      <View
        testID={`world-tile-${item.id}`}
        accessibilityLabel={`${item.name}${tile.locked ? ' (locked)' : ''}`}
      >
        <View
          style={[
            styles.tile,
            tile.locked
              ? [styles.tileLocked, glowStyle({ color: colors.border, radius: 10, opacity: 0.1 })]
              : [{ backgroundColor: accentColor(item.id), borderColor: tone }],
          ]}
        >
          <RNText
            style={[styles.glyph, tile.locked && styles.glyphLocked]}
            maxFontSizeMultiplier={GLYPH_MAX_FONT_SIZE}
            testID={`world-tile-${item.id}-glyph`}
          >
            {glyph}
          </RNText>
        </View>
      </View>
      <Text variant="caption" color="textMuted" style={styles.tileLabel}>
        {item.name}
      </Text>
    </Pop>
  );
}

const styles = StyleSheet.create({
  stack: {
    width: '100%',
    gap: spacing.sm,
  },
  dock: {
    borderRadius: radii.xl,
    borderWidth: 2,
    borderColor: hexToRgba(colors.accentGrape, 0.35),
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.md,
  },
  dockHeader: {
    gap: spacing.xxs,
  },
  zone: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    gap: spacing.sm,
  },
  zoneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.xs,
  },
  zoneEmoji: {
    fontSize: 16,
  },
  tileRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tileWrap: {
    alignItems: 'center',
    width: TILE_SLOT,
    gap: spacing.xxs,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  tileLocked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
  glyph: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16,
  },
  glyphLocked: {
    color: colors.textMuted,
    fontSize: 18,
  },
  tileLabel: {
    maxWidth: TILE_SLOT,
    textAlign: 'center',
  },
});
