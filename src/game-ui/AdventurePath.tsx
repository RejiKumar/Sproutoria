import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';

import { CharacterSprite } from '@/character';
import { PressedScale } from '@/design-system/PressedScale';
import { Text } from '@/design-system/Text';
import { Pulse } from '@/motion/primitives';
import { useLayoutSize } from '@/game-ui/useLayoutSize';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import type { CharacterDefinition, ContentPack } from '@/data/model/content';

export type AdventureNodeState = 'done' | 'current' | 'open' | 'locked';

export interface AdventureNode {
  id: string;
  label: string;
  glyph: string;
  caption?: string;
  state: AdventureNodeState;
  tone: string;
}

export interface AdventurePathProps {
  nodes: AdventureNode[];
  /** Mascot shown riding on the current node, like the reference world map. */
  mascot?: { character: CharacterDefinition; pack: ContentPack } | null;
  onPressNode?: (id: string) => void;
  testID?: string;
}

const NODE = 62;
const NODE_SLOT_WIDTH = 140;
const STEP = 108;
/** Room under the last node for its two label lines, so they are never cut off. */
const LABEL_ROOM = 76;
const AMPLITUDE = 0.28;

/**
 * Winding level trail inspired by the reference world map: numbered circular
 * nodes snake down a dotted Skia path with completed, current, open, and locked
 * states, plus the mascot standing on the current level.
 */
export function AdventurePath({
  nodes,
  mascot,
  onPressNode,
  testID = 'adventure-path',
}: AdventurePathProps) {
  const size = useLayoutSize(320, Math.max(280, nodes.length * STEP) + LABEL_ROOM);
  const width = size.width;
  const height = Math.max(280, nodes.length * STEP) + LABEL_ROOM;

  const points = useMemo(() => {
    const center = width / 2;
    const amplitude = width * AMPLITUDE;
    const top = NODE / 2 + (mascot ? 58 : 12);
    const usable = height - LABEL_ROOM - top - NODE / 2;
    const step = nodes.length > 1 ? usable / (nodes.length - 1) : 0;
    return nodes.map((node, index) => ({
      id: node.id,
      x: center + Math.sin(index * 1.05) * amplitude,
      y: nodes.length > 1 ? top + step * index : top,
    }));
  }, [nodes, width, height, mascot]);

  const trail = useMemo(() => {
    const path = Skia.Path.Make();
    const first = points[0];
    if (!first) {
      return path;
    }
    path.moveTo(first.x, first.y);
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const current = points[index];
      const midY = (previous.y + current.y) / 2;
      path.cubicTo(previous.x, midY, current.x, midY, current.x, current.y);
    }
    return path;
  }, [points]);

  /** Stepping stones between nodes, the reference's dotted trail. */
  const stones = useMemo(() => {
    const dots: { key: string; x: number; y: number }[] = [];
    for (let index = 1; index < points.length; index += 1) {
      const from = points[index - 1];
      const to = points[index];
      const midY = (from.y + to.y) / 2;
      const steps = 4;
      for (let step = 1; step <= steps; step += 1) {
        const t = step / (steps + 1);
        // Same cubic easing as the trail, evaluated per axis for the dot position.
        const ease = (a: number, b: number) =>
          (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3 * b;
        dots.push({
          key: `stone-${index}-${step}`,
          x: ease(from.x, to.x),
          y: ease(from.y, midY) * (1 - t) + ease(midY, to.y) * t,
        });
      }
    }
    return dots;
  }, [points]);

  return (
    <View testID={testID} onLayout={size.onLayout} style={[styles.stage, { height }]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group>
          <Path
            path={trail}
            style="stroke"
            strokeWidth={3}
            strokeCap="round"
            color={hexToRgba(palette.gameBlueBright, 0.22)}
          />
          {stones.map((stone) => (
            <Circle
              key={stone.key}
              cx={stone.x}
              cy={stone.y}
              r={4}
              color={hexToRgba(palette.gameSnow, 0.3)}
            />
          ))}
        </Group>
      </Canvas>

      {points.map((point, index) => {
        const node = nodes[index];
        if (!node) {
          return null;
        }
        const isCurrent = node.state === 'current';
        // Several games can be "current" at once; the mascot stands on the first only, so it never
        // piles up over the neighbouring nodes and labels.
        const hasMascot =
          isCurrent && mascot && nodes.findIndex((n) => n.state === 'current') === index;
        return (
          <View
            key={node.id}
            testID={`adventure-node-${node.id}`}
            style={[styles.nodeSlot, { left: point.x - NODE / 2, top: point.y - NODE / 2 }]}
          >
            {hasMascot && mascot ? (
              <View pointerEvents="none" style={styles.mascot} testID="adventure-mascot">
                <CharacterSprite
                  character={mascot.character}
                  pack={mascot.pack}
                  size={66}
                  state="idle"
                />
              </View>
            ) : null}
            <Pulse active={isCurrent} retriggerId={node.id}>
              <AdventureNodeBadge
                node={node}
                onPress={onPressNode ? () => onPressNode(node.id) : undefined}
              />
            </Pulse>
            {/* No `numberOfLines`: a game name is content and is always shown in full, wrapping
                onto a second line inside the widened node slot. */}
            <Text variant="caption" style={styles.label}>
              {node.label}
            </Text>
            {node.caption ? (
              <Text
                variant="caption"
                style={[styles.caption, isCurrent ? styles.captionCurrent : undefined]}
              >
                {node.caption}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function AdventureNodeBadge({ node, onPress }: { node: AdventureNode; onPress?: () => void }) {
  const locked = node.state === 'locked';
  const done = node.state === 'done';
  const current = node.state === 'current';
  const size = current ? NODE + 6 : NODE;

  const badge = (
    <View
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${node.label}${locked ? ' (locked)' : ''}`}
      accessibilityState={{ disabled: locked || !onPress }}
      testID={`adventure-badge-${node.id}`}
      style={[
        styles.node,
        { width: size, height: size, borderRadius: size / 2 },
        locked
          ? [styles.nodeLocked, glowStyle({ color: palette.gameSnow, radius: 8, opacity: 0.06 })]
          : done
            ? [
                { backgroundColor: hexToRgba(node.tone, 0.9) },
                { borderColor: hexToRgba(palette.gameSnow, 0.45) },
                glowStyle({ color: node.tone, radius: 14, opacity: 0.4 }),
              ]
            : current
              ? [
                  { backgroundColor: palette.gameGold },
                  { borderColor: palette.gameSnow },
                  glowStyle({ color: palette.gameGold, radius: 22, opacity: 0.65 }),
                ]
              : [
                  { backgroundColor: hexToRgba(palette.gameNavyLight, 0.9) },
                  { borderColor: hexToRgba(palette.gameBlueBright, 0.6) },
                  glowStyle({ color: palette.gameBlueBright, radius: 12, opacity: 0.25 }),
                ],
      ]}
    >
      {locked ? (
        <Text variant="title" style={styles.glyphLocked}>
          🔒
        </Text>
      ) : (
        <Text variant="title" style={[styles.glyph, current ? styles.glyphCurrent : undefined]}>
          {node.glyph}
        </Text>
      )}
      {done ? (
        <View style={styles.doneBadge} testID={`adventure-done-${node.id}`}>
          <Text variant="caption" style={styles.doneTick}>
            ✓
          </Text>
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return badge;
  }

  return (
    <PressedScale onPress={onPress} style={styles.nodePress} disabled={locked}>
      {badge}
    </PressedScale>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    alignSelf: 'center',
  },
  nodeSlot: {
    position: 'absolute',
    // Wide enough for a full game name on up to two lines; the slot is centred on the node.
    width: NODE_SLOT_WIDTH,
    alignItems: 'center',
    marginLeft: -NODE_SLOT_WIDTH / 2 + NODE / 2,
    gap: spacing.xxs,
  },
  nodePress: {
    borderRadius: radii.pill,
  },
  node: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  nodeLocked: {
    backgroundColor: hexToRgba(palette.gameAbyss, 0.85),
    borderColor: hexToRgba(palette.gameSnow, 0.18),
  },
  glyph: {
    fontSize: 26,
  },
  glyphLocked: {
    fontSize: 20,
  },
  glyphCurrent: {
    fontSize: 30,
  },
  doneBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.gameMint,
    borderWidth: 2,
    borderColor: palette.gameDeep,
  },
  doneTick: {
    color: palette.gameDeep,
    fontWeight: '800',
  },
  mascot: {
    position: 'absolute',
    top: -56,
  },
  label: {
    color: palette.gameSnow,
    textAlign: 'center',
  },
  caption: {
    color: hexToRgba(palette.gameSnow, 0.66),
    textAlign: 'center',
  },
  captionCurrent: {
    color: palette.gameGold,
    fontWeight: '700',
  },
});
