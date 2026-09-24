import { useWindowDimensions } from 'react-native';

export const BREAKPOINTS = {
  compact: 400,
  tablet: 768,
} as const;

export type BreakpointName = 'compact' | 'tablet' | 'wide';

export function breakpointFor(width: number): BreakpointName {
  if (width < BREAKPOINTS.compact) {
    return 'compact';
  }
  if (width < BREAKPOINTS.tablet) {
    return 'tablet';
  }
  return 'wide';
}

export interface ResponsiveOptions<T> {
  default: T;
  at?: Partial<Record<BreakpointName, T>>;
}

export function responsiveValue<T>(breakpoint: BreakpointName, options: ResponsiveOptions<T>): T {
  return options.at?.[breakpoint] ?? options.default;
}

export function useBreakpoints(): BreakpointName {
  const { width } = useWindowDimensions();
  return breakpointFor(width);
}
