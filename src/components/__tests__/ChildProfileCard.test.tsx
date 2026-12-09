import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ChildProfileCard } from '@/components/ChildProfileCard';
import type { ContentPack } from '@/data/model/content';

function pack(characters: ContentPack['characters']): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '1.0.0', packName: 'test', locale: 'en' },
    skills: [],
    worlds: [],
    games: [],
    levels: [],
    questions: [],
    rewards: [],
    characters,
    items: [],
    achievements: [],
    assets: [],
  };
}

describe('ChildProfileCard', () => {
  it('presents the avatar, nickname, age band, and world', async () => {
    await render(
      <ChildProfileCard
        nickname="Mia"
        avatarId="sprout-ladybug"
        ageBand="early"
        worldName="WonderSprout Grove"
        onStart={() => undefined}
      />,
    );
    expect(screen.getByText('Hi, Mia!')).toBeTruthy();
    expect(screen.getByText('Ladybug · early age band')).toBeTruthy();
    expect(screen.getByText('Your world: WonderSprout Grove')).toBeTruthy();
    expect(screen.getByText('L')).toBeTruthy();
  });

  it('fires the start action', async () => {
    const onStart = jest.fn();
    await render(
      <ChildProfileCard
        nickname="Mia"
        avatarId="sprout-flower"
        ageBand="middle"
        worldName="WonderSprout Grove"
        onStart={onStart}
      />,
    );
    fireEvent.press(screen.getByText('Start playing'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('renders the world pending line when no world is available', async () => {
    await render(
      <ChildProfileCard nickname="Mia" avatarId="sprout-sun" ageBand="late" worldName={null} />,
    );
    expect(screen.getByText('A world is on its way')).toBeTruthy();
  });

  it('falls back to a safe avatar presentation for unknown ids', async () => {
    await render(
      <ChildProfileCard
        nickname="Mia"
        avatarId="sprout-unknown"
        ageBand="early"
        worldName="WonderSprout Grove"
      />,
    );
    expect(screen.getAllByText('B').length).toBeGreaterThan(0);
  });

  it('renders the content character sprite when a character matches the avatar', async () => {
    await render(
      <ChildProfileCard
        nickname="Mia"
        avatarId="sprout-ladybug"
        ageBand="early"
        worldName="WonderSprout Grove"
        pack={pack([{ id: 'sprout-ladybug', name: 'Ladybug', emblem: '🐞' }])}
      />,
    );
    expect(screen.getByText('Hi, Mia!')).toBeTruthy();
    expect(screen.getByTestId('character-sprout-ladybug')).toBeTruthy();
    expect(screen.getByText('🐞')).toBeTruthy();
  });

  it('falls back to the avatar badge when the pack has no matching character', async () => {
    await render(
      <ChildProfileCard
        nickname="Mia"
        avatarId="sprout-sun"
        ageBand="late"
        worldName="WonderSprout Grove"
        pack={pack([{ id: 'sprout-flower', name: 'Flower', emblem: '🌸' }])}
      />,
    );
    expect(screen.getByText('S')).toBeTruthy();
    expect(screen.queryByTestId('character-sprout-sun')).toBeNull();
  });
});
