import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ChildProfileCard } from '@/components/ChildProfileCard';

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
});
