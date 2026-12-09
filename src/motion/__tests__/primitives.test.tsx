import { describe, expect, it } from '@jest/globals';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { Float, Pop, Pulse, Reveal, Shake } from '@/motion/primitives';
import { ReduceMotionContext } from '@/motion/reduce-motion';

function ReduceOnly({ children }: { children: React.ReactNode }) {
  return <ReduceMotionContext.Provider value={true}>{children}</ReduceMotionContext.Provider>;
}

describe('motion primitives', () => {
  it('Reveal shows its children', async () => {
    await render(
      <Reveal retriggerId="q1">
        <Text>Revealed</Text>
      </Reveal>,
    );
    expect(screen.getByText('Revealed')).toBeTruthy();
  });

  it('Pop shows its children', async () => {
    await render(
      <Pop active retriggerId="item-1">
        <Text>Popped</Text>
      </Pop>,
    );
    expect(screen.getByText('Popped')).toBeTruthy();
  });

  it('Pulse shows its children', async () => {
    await render(
      <Pulse active retriggerId="q1">
        <Text>Pulsing</Text>
      </Pulse>,
    );
    expect(screen.getByText('Pulsing')).toBeTruthy();
  });

  it('Shake shows its children', async () => {
    await render(
      <Shake active retriggerId="q1">
        <Text>Shaking</Text>
      </Shake>,
    );
    expect(screen.getByText('Shaking')).toBeTruthy();
  });

  it('Float shows its children', async () => {
    await render(
      <Float active>
        <Text>Floating</Text>
      </Float>,
    );
    expect(screen.getByText('Floating')).toBeTruthy();
  });

  it('renders static views under reduce motion', async () => {
    await render(
      <ReduceOnly>
        <Reveal active retriggerId="q1">
          <Text>r</Text>
        </Reveal>
        <Pop active retriggerId="i1">
          <Text>p</Text>
        </Pop>
        <Pulse active retriggerId="q1">
          <Text>pu</Text>
        </Pulse>
        <Shake active retriggerId="q1">
          <Text>s</Text>
        </Shake>
        <Float active>
          <Text>f</Text>
        </Float>
      </ReduceOnly>,
    );
    expect(screen.getByText('r')).toBeTruthy();
    expect(screen.getByText('p')).toBeTruthy();
    expect(screen.getByText('pu')).toBeTruthy();
    expect(screen.getByText('s')).toBeTruthy();
    expect(screen.getByText('f')).toBeTruthy();
  });

  it('retriggers without crashing when the retriggerId changes', async () => {
    const { rerender } = await render(
      <Pulse active retriggerId="a">
        <Text>again</Text>
      </Pulse>,
    );
    await rerender(
      <Shake active retriggerId="b">
        <Text>again</Text>
      </Shake>,
    );
    expect(screen.getByText('again')).toBeTruthy();
  });
});
