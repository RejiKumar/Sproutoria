import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { WorldMap } from '@/components/WorldMap';
import type { WorldItemDefinition } from '@/data/model/content';
import type { WorldState } from '@/world';

function item(id: string, name: string): WorldItemDefinition {
  return { id, worldId: 'world-1', kind: 'plant', name, emblem: name.charAt(0) };
}

const lockedState: WorldState = {
  zones: [
    {
      zone: 'meadow',
      items: [
        { item: item('t1', 'Seedling'), locked: true },
        { item: item('t2', 'Sunflower'), locked: false },
      ],
    },
  ],
  placedCount: 1,
  totalCount: 2,
};

describe('WorldMap', () => {
  it('renders zones, tiles, and lock state', async () => {
    await render(<WorldMap worldName="WonderSprout Grove" state={lockedState} />);
    expect(screen.getByText('WonderSprout Grove')).toBeTruthy();
    expect(screen.getByText('1 of 2 placed')).toBeTruthy();
    expect(screen.getByText('meadow')).toBeTruthy();
    expect(screen.getByTestId('world-tile-t1')).toBeTruthy();
    expect(screen.getByTestId('world-tile-t2')).toBeTruthy();
    expect(screen.getByLabelText('Seedling (locked)')).toBeTruthy();
  });

  it('reflects newly unlocked tiles without crashing', async () => {
    const { rerender } = await render(<WorldMap worldName="W" state={lockedState} />);
    const unlocked: WorldState = {
      zones: [
        {
          zone: 'meadow',
          items: [
            { item: item('t1', 'Seedling'), locked: false },
            { item: item('t2', 'Sunflower'), locked: false },
          ],
        },
      ],
      placedCount: 2,
      totalCount: 2,
    };
    await rerender(<WorldMap worldName="W" state={unlocked} />);
    expect(screen.getByText('2 of 2 placed')).toBeTruthy();
    expect(screen.getByLabelText('Seedling')).toBeTruthy();
  });

  it('renders an empty map and a second unlock of an additional tile', async () => {
    const empty: WorldState = {
      zones: [{ zone: 'meadow', items: [{ item: item('t1', 'Seedling'), locked: true }] }],
      placedCount: 0,
      totalCount: 1,
    };
    const { rerender } = await render(<WorldMap worldName="W" state={empty} />);
    expect(screen.getByText('0 of 1 placed')).toBeTruthy();
    await rerender(<WorldMap worldName="W" state={lockedState} />);
    expect(screen.getByText('1 of 2 placed')).toBeTruthy();
  });
});
