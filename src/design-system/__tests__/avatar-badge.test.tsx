import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { AvatarBadge } from '@/design-system/AvatarBadge';

describe('AvatarBadge', () => {
  it('renders the emoji with an accessibility label', async () => {
    await render(<AvatarBadge emoji="🦊" />);
    expect(screen.getByText('🦊')).toBeTruthy();
    expect(screen.getByLabelText('🦊')).toBeTruthy();
  });

  it('shrinks to a minimum size', async () => {
    await render(<AvatarBadge emoji="🦊" size={8} />);
    const badge = screen.getByLabelText('🦊');
    expect(StyleSheet.flatten(badge.props.style)).toMatchObject({ width: 24, height: 24 });
  });
});
