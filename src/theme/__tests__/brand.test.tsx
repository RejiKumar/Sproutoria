import { describe, expect, it } from '@jest/globals';

import { render, screen } from '@testing-library/react-native';

import { BrandMark } from '@/design-system/BrandMark';
import { brand, theme } from '@/theme';

describe('brand', () => {
  it('names the visible product Sproutoria from a single source', () => {
    expect(brand.name).toBe('Sproutoria');
    expect(theme.brand.name).toBe(brand.name);
  });

  it('carries the tagline and a wordmark for narrow slots', () => {
    expect(brand.tagline).toBe('Learn. Explore. Create. Grow.');
    expect(brand.wordmark).toBe('Sproutoria'.toUpperCase());
  });

  it('exposes a seed glyph as the visual signature', () => {
    expect(brand.seedGlyph.length).toBeGreaterThan(0);
  });

  it('renders the name and tagline from the brand source', async () => {
    await render(<BrandMark tagline />);
    expect(screen.getByTestId('brand-name')).toHaveTextContent(brand.name);
    expect(screen.getByTestId('brand-tagline')).toHaveTextContent(brand.tagline);
  });

  it('renders the wordmark without a tagline in a compact slot', async () => {
    await render(<BrandMark size="compact" tagline />);
    expect(screen.getByTestId('brand-name')).toHaveTextContent(brand.wordmark);
    expect(screen.queryByTestId('brand-tagline')).toBeNull();
  });

  it('omits the tagline unless it is asked for', async () => {
    await render(<BrandMark />);
    expect(screen.getByTestId('brand-name')).toHaveTextContent(brand.name);
    expect(screen.queryByTestId('brand-tagline')).toBeNull();
  });
});
