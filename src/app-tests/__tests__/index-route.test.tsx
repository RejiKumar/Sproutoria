import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import Index from '../../../app/index';

const mockRedirect = jest.fn((_props: { href: string }) => null);
jest.mock('expo-router', () => ({
  Redirect: (props: { href: string }) => mockRedirect(props),
}));

describe('index route', () => {
  it('sends the launch address to the world, so the app never opens on Unmatched Route', async () => {
    await render(<Index />);
    expect(mockRedirect).toHaveBeenCalledWith({ href: '/world' });
  });
});
