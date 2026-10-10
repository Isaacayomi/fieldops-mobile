import { useContext } from 'react';
import { Text as NativeText, type TextProps } from 'react-native';
import { FontReadyContext } from '@/shared/theme/FontContext';
import { colors, typography } from '@/shared/theme/tokens';
type Props = TextProps & { variant?: keyof typeof typography };
export function Text({ variant = 'body', style, ...props }: Props) {
  const ready = useContext(FontReadyContext);
  const { fontFamily, ...metrics } = typography[variant];
  return (
    <NativeText
      {...props}
      style={[{ color: colors.ink }, metrics, ready && { fontFamily }, style]}
    />
  );
}
