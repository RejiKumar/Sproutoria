/**
 * WCAG 2.x relative luminance and contrast ratio, implemented as pure functions so every
 * text-on-surface pair the app renders can be machine-checked by `contrast.test.ts`.
 *
 * The established thresholds are WCAG AA: 4.5:1 for body text and 3:1 for large text
 * (titles/headings). The palette keeps muted text at least as bright as the 4.5:1 floor on the
 * darkest surface it sits on, and decorative tints or glyphs are exempt.
 */

/** Returns false when the input is not a 6-digit hex colour the app is allowed to render. */
export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

/** WCAG linearized channel value for a single 0-255 component. */
export function linearize(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  if (!isHexColor(hex)) {
    throw new Error(`contrast: expected a #rrggbb colour, got ${hex}`);
  }
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
}

/** WCAG contrast ratio between two colours; always >= 1. */
export function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

export const WCAG_AA = {
  bodyText: 4.5,
  largeText: 3,
} as const;

/** Measurement safety margin so a checked pair never flips on rounding noise. */
const MARGIN = 0.05;

/**
 * The semantic floor for a pair of tokens used together, expressed either as body text (4.5) or
 * large text (3). A pair is acceptable when its ratio is at or above the floor with a small margin,
 * so small measurement changes never flip a checked pair.
 */
export function passesContrast(
  foreground: string,
  background: string,
  floor: number = WCAG_AA.bodyText,
): boolean {
  return contrastRatio(foreground, background) >= floor + MARGIN;
}
