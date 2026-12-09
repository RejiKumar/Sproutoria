import { describe, expect, it } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const insets = { top: 4, right: 5, bottom: 6, left: 7 };

function InsetsWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

describe('Screen', () => {
  it('renders children inside a full-bleed, centered column', async () => {
    await render(
      <Screen>
        <Text>Hello screen</Text>
      </Screen>,
      { wrapper: InsetsWrapper },
    );
    expect(screen.getByText('Hello screen')).toBeTruthy();
  });

  it('fills the atmosphere and applies safe-area insets', async () => {
    const { toJSON } = await render(
      <Screen>
        <Text>content</Text>
      </Screen>,
      { wrapper: InsetsWrapper },
    );
    const wrapper = toJSON();
    expect(wrapper).not.toBeNull();
    if (wrapper && !Array.isArray(wrapper) && typeof wrapper === 'object' && 'props' in wrapper) {
      const style = StyleSheet.flatten(wrapper.props.style as object);
      expect(style).toMatchObject({
        backgroundColor: colors.background,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      });
    }
  });

  it('caps content width to the responsive max', async () => {
    const { toJSON } = await render(
      <Screen>
        <Text>content</Text>
      </Screen>,
      { wrapper: InsetsWrapper },
    );
    const wrapper = toJSON();
    if (
      wrapper &&
      !Array.isArray(wrapper) &&
      typeof wrapper === 'object' &&
      'children' in wrapper
    ) {
      const content = wrapper.children?.[0];
      if (typeof content === 'object' && content && 'props' in content) {
        const style = StyleSheet.flatten(content.props.style as object);
        expect(style).toMatchObject({ maxWidth: spacing.maxWidth });
      }
    }
  });
});
