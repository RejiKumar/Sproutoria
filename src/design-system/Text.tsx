import { Text as RNText, TextProps } from 'react-native';

import { colors } from '@/theme/colors';
import { typography, type TextStyleShape, type TypographyVariant } from '@/theme/typography';

type TextColor = keyof typeof colors;

export interface DesignTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: TextColor;
}

export function Text({ variant = 'body', color = 'text', style, ...props }: DesignTextProps) {
  const textStyle = typography[variant] as TextStyleShape;
  return <RNText {...props} style={[textStyle, { color: colors[color] }, style]} />;
}
