import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { RiveView } from '@rive-app/react-native';

import { CharacterSprite } from '@/character/Sprite';
import { ReduceMotionContext } from '@/motion/reduce-motion';
import type { CharacterDefinition, ContentPack } from '@/data/model/content';

jest.mock('@/character/riveAssets', () => ({
  resolveRiveResource: (path: string | undefined) => (path === 'assets/sprout.riv' ? 7 : null),
}));

const flower: CharacterDefinition = { id: 'sprout-flower', name: 'Flower', emblem: '🌸' };

function pack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '1.0.0', packName: 'test', locale: 'en' },
    skills: [],
    worlds: [],
    games: [],
    levels: [],
    questions: [],
    rewards: [],
    characters: [flower],
    items: [],
    achievements: [],
    assets: [{ id: 'a1', kind: 'riv', path: 'assets/sprout.riv' }],
  };
}

describe('CharacterSprite', () => {
  it('renders the emblem badge when the character has no asset', async () => {
    await render(<CharacterSprite character={flower} pack={pack()} />);
    expect(screen.getByTestId('character-sprout-flower')).toBeTruthy();
    expect(screen.getByText('🌸')).toBeTruthy();
  });

  it('falls back to the emblem when the asset path is not registered with Metro', async () => {
    const p = pack();
    p.assets = [{ id: 'a1', kind: 'riv', path: 'assets/unregistered.riv' }];
    await render(<CharacterSprite character={{ ...flower, assetId: 'a1' }} pack={p} />);
    expect(screen.getByText('🌸')).toBeTruthy();
  });

  it('renders the rive view when the asset resolves', async () => {
    await render(<CharacterSprite character={{ ...flower, assetId: 'a1' }} pack={pack()} />);
    expect(jest.mocked(RiveView)).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('🌸')).toBeNull();
    expect(screen.getByTestId('character-sprout-flower')).toBeTruthy();
  });

  it('keeps the emblem static under reduce motion', async () => {
    jest.mocked(RiveView).mockClear();
    await render(
      <ReduceMotionContext.Provider value={true}>
        <CharacterSprite character={{ ...flower, assetId: 'a1' }} pack={pack()} />
      </ReduceMotionContext.Provider>,
    );
    expect(screen.getByText('🌸')).toBeTruthy();
    expect(jest.mocked(RiveView)).not.toHaveBeenCalled();
  });
});
