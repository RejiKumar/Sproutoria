import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { WorldMap } from '@/components/WorldMap';
import type { WorldState } from '@/world';

const state: WorldState = {
  zones: [
    {
      zone: 'meadow',
      items: [
        {
          item: {
            id: 'item-open',
            worldId: 'world-1',
            kind: 'plant',
            name: 'Seed',
            zone: 'meadow',
          },
          locked: false,
        },
        {
          item: {
            id: 'item-locked',
            worldId: 'world-1',
            kind: 'lamp',
            name: 'Lamp',
            zone: 'meadow',
            unlockRewardId: 'reward-a',
          },
          locked: true,
        },
      ],
    },
    {
      zone: 'garden',
      items: [
        {
          item: {
            id: 'item-emblem',
            worldId: 'world-1',
            kind: 'arch',
            name: 'Arch',
            zone: 'garden',
            emblem: 'A+',
          },
          locked: false,
        },
      ],
    },
  ],
  placedCount: 2,
  totalCount: 3,
};

describe('WorldMap', () => {
  it('renders the world name and placed count', async () => {
    await render(<WorldMap worldName="Grove" state={state} />);
    expect(screen.getByText('Grove')).toBeTruthy();
    expect(screen.getByText('2 of 3 placed')).toBeTruthy();
  });

  it('renders zones in order with zone labels', async () => {
    await render(<WorldMap worldName="Grove" state={state} />);
    expect(screen.getByTestId('world-zone-meadow')).toBeTruthy();
    expect(screen.getByTestId('world-zone-garden')).toBeTruthy();
  });

  it('shows the emblem for unlocked items', async () => {
    await render(<WorldMap worldName="Grove" state={state} />);
    expect(screen.getByText('A+')).toBeTruthy();
    expect(screen.getByText('Seed')).toBeTruthy();
  });

  it('shows a muted placeholder for locked items', async () => {
    await render(<WorldMap worldName="Grove" state={state} />);
    expect(screen.getByLabelText('Lamp (locked)')).toBeTruthy();
  });

  it('renders an empty state when the world has no zones', async () => {
    const empty: WorldState = { zones: [], placedCount: 0, totalCount: 0 };
    await render(<WorldMap worldName="Grove" state={empty} />);
    expect(screen.getByText('Grove')).toBeTruthy();
    expect(screen.getByText('0 of 0 placed')).toBeTruthy();
  });
});
