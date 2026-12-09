import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Card } from '@/design-system/Card';

describe('Card', () => {
  it('renders children as a plain surface', async () => {
    await render(
      <Card>
        <Text>Card body</Text>
      </Card>,
    );
    expect(screen.getByText('Card body')).toBeTruthy();
  });

  it('becomes a pressable button when onPress is provided', async () => {
    const onPress = jest.fn();
    await render(
      <Card onPress={onPress}>
        <Text>Tap</Text>
      </Card>,
    );
    expect(screen.getByRole('button')).toBeTruthy();
    fireEvent.press(screen.getByText('Tap'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
