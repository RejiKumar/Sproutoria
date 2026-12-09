import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { BackButton } from '@/design-system/BackButton';
import { BackControl } from '@/design-system/BackControl';
import { useGoBack } from '@/navigation/useGoBack';

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: mockReplace, canGoBack: () => mockCanGoBack }),
}));

function Probe() {
  const goBack = useGoBack();
  return (
    <Pressable onPress={goBack} accessibilityLabel="go">
      <Text>go</Text>
    </Pressable>
  );
}

describe('useGoBack', () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockReplace.mockClear();
    mockCanGoBack = true;
  });

  it('goes back when there is somewhere to go back to', async () => {
    await render(<Probe />);
    await fireEvent.press(screen.getByLabelText('go'));
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('lands on the world instead of a dead button when there is no history', async () => {
    mockCanGoBack = false;
    await render(<Probe />);
    await fireEvent.press(screen.getByLabelText('go'));
    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/world');
  });

  it('powers the shared back button', async () => {
    await render(<BackButton />);
    await fireEvent.press(screen.getByLabelText('Back'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('lets a screen decide what its back control does', async () => {
    const onPress = jest.fn();
    await render(<BackControl onPress={onPress} />);
    await fireEvent.press(screen.getByLabelText('Back'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(mockBack).not.toHaveBeenCalled();
  });
});
