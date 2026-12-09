import { describe, expect, it } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ReduceMotionContext, ReduceMotionProvider, useReduceMotion } from '@/motion/reduce-motion';

function Probe() {
  return <Text>{useReduceMotion() ? 'reduced' : 'normal'}</Text>;
}

function Tree({ provider = false }: { provider?: boolean }) {
  return <ReduceMotionContext.Provider value={provider}>{<Probe />}</ReduceMotionContext.Provider>;
}

describe('useReduceMotion', () => {
  it('defaults to normal motion without a provider', async () => {
    await render(<Probe />);
    expect(await screen.findByText('normal')).toBeTruthy();
  });

  it('reads the context value from the provider', async () => {
    await render(<Tree />);
    expect(await screen.findByText('normal')).toBeTruthy();
    await render(<Tree provider />);
    expect(await screen.findByText('reduced')).toBeTruthy();
  });
});

describe('ReduceMotionProvider', () => {
  it('mounts and renders children without crashing', async () => {
    function Wrapper({ children }: PropsWithChildren) {
      return <ReduceMotionProvider>{children}</ReduceMotionProvider>;
    }
    await render(<Probe />, { wrapper: Wrapper });
    expect(screen.getByText('normal')).toBeTruthy();
  });
});
