import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import { Text } from './Text';
type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
  variant?: 'primary' | 'secondary' | 'filter';
};
export function Button({
  label,
  onPress,
  disabled = false,
  busy = false,
  selected,
  variant = 'primary',
}: Props) {
  const palette = colors;
  const primary = variant === 'primary';
  const activeFilter = variant === 'filter' && selected;
  const foreground = primary || activeFilter ? palette.surface : palette.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{
        disabled: disabled || busy,
        busy,
        ...(selected === undefined ? {} : { selected }),
      }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: primary
            ? pressed
              ? palette.accentPressed
              : palette.accent
            : activeFilter
              ? palette.ink
              : pressed
                ? palette.background
                : palette.surface,
          borderColor: primary
            ? pressed
              ? palette.accentPressed
              : palette.accent
            : activeFilter
              ? palette.ink
              : palette.controlBorder,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      {busy && <ActivityIndicator color={foreground} />}
      <Text variant="control" style={{ color: foreground }}>
        {label}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    minWidth: 48,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
