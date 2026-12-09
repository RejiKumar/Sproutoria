import { Component, PropsWithChildren, type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Fit, RiveView, useRiveFile } from '@rive-app/react-native';

import { AvatarBadge } from '@/design-system/AvatarBadge';
import { resolveRiveResource } from '@/character/riveAssets';
import { resolveCharacterAsset } from '@/character/resolve';
import { clampCharacterState, type CharacterState } from '@/character/state';
import { Pop } from '@/motion/primitives';
import { useReduceMotion } from '@/motion/reduce-motion';
import type { CharacterDefinition, ContentPack } from '@/data/model/content';

export interface CharacterSpriteProps {
  character: CharacterDefinition;
  pack: ContentPack;
  state?: CharacterState | string;
  size?: number;
}

class RiveBoundary extends Component<PropsWithChildren<{ fallback: ReactNode }>> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function RiveCharacterSource({
  source,
  state,
  size,
  emblem,
  characterId,
}: {
  source: number;
  state: CharacterState;
  size: number;
  emblem: string;
  characterId: string;
}) {
  const [failed, setFailed] = useState(false);
  const { riveFile, isLoading, error } = useRiveFile(source);
  const shouldFallback = failed || (!isLoading && (error !== null || !riveFile));

  if (shouldFallback) {
    return <AvatarBadge emoji={emblem} id={characterId} size={size} />;
  }

  return (
    <RiveBoundary fallback={<AvatarBadge emoji={emblem} id={characterId} size={size} />}>
      <View style={[styles.riveFrame, { width: size, height: size }]}>
        {riveFile ? (
          <RiveView
            file={riveFile}
            stateMachineName={state}
            autoPlay
            fit={Fit.Contain}
            style={StyleSheet.absoluteFill}
            onError={() => setFailed(true)}
          />
        ) : null}
      </View>
    </RiveBoundary>
  );
}

/**
 * Content-driven character visual. Renders the character's Rive asset when one
 * is declared in the content pack, otherwise (or when Reduce Motion is on)
 * falls back to the emblem badge. Never throws.
 */
export function CharacterSprite({
  character,
  pack,
  state = 'idle',
  size = 64,
}: CharacterSpriteProps) {
  const reduceMotion = useReduceMotion();
  const activeState = clampCharacterState(state);
  const asset = resolveCharacterAsset(character, pack);
  const source = asset ? resolveRiveResource(asset.path) : null;
  const fallback = <AvatarBadge emoji={character.emblem} id={character.id} size={size} />;

  let content: React.ReactNode;
  if (!reduceMotion && source !== null && asset) {
    content = (
      <RiveCharacterSource
        source={source}
        state={activeState}
        size={size}
        emblem={character.emblem}
        characterId={character.id}
      />
    );
  } else {
    content = fallback;
  }

  if (activeState === 'celebrate') {
    content = (
      <Pop active retriggerId={character.id} style={styles.circle}>
        {content}
      </Pop>
    );
  }

  return (
    <View
      testID={`character-${character.id}`}
      accessibilityLabel={character.name}
      style={[styles.circle, { width: size, height: size }]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  riveFrame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
