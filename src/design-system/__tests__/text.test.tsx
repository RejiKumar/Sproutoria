import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';

describe('Text', () => {
  it('renders children by default in body style', async () => {
    const root = await render(<Text>Hello</Text>);
    expect(screen.getByText('Hello')).toBeTruthy();
    const node = root.toJSON();
    if (node && !Array.isArray(node) && 'props' in node) {
      const style = StyleSheet.flatten(node.props.style as object);
      expect(style).toMatchObject({
        fontSize: typography.body.fontSize,
        lineHeight: typography.body.lineHeight,
        color: colors.text,
      });
    }
  });

  it('applies the chosen typography variant', async () => {
    const root = await render(<Text variant="title">Big</Text>);
    const node = root.toJSON();
    if (node && !Array.isArray(node) && 'props' in node) {
      const style = StyleSheet.flatten(node.props.style as object);
      expect(style).toMatchObject({
        fontSize: typography.title.fontSize,
        lineHeight: typography.title.lineHeight,
      });
    }
  });

  it('applies the chosen color token', async () => {
    const root = await render(<Text color="danger">Careful</Text>);
    const node = root.toJSON();
    if (node && !Array.isArray(node) && 'props' in node) {
      const style = StyleSheet.flatten(node.props.style as object);
      expect(style).toMatchObject({ color: colors.danger });
    }
  });

  it('spreads caller styles over the variant', async () => {
    const root = await render(<Text style={{ fontSize: 99 }}>Custom</Text>);
    const node = root.toJSON();
    if (node && !Array.isArray(node) && 'props' in node) {
      const style = StyleSheet.flatten(node.props.style as object);
      expect(style).toMatchObject({ fontSize: 99, color: colors.text });
    }
  });
});
