import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import { Text } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'filter';
};

export function Button({
  label,
  onPress,
  disabled = false,
  busy = false,
  selected,
  variant = 'primary',
}: Props) {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isFilter = variant === 'filter';
  const activeFilter = isFilter && selected;

  // Determine foreground text/icon color
  const foreground =
    isPrimary || isDanger || activeFilter ? '#FFFFFF' : colors.ink;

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
        isPrimary && {
          backgroundColor: pressed ? colors.accentPressed : colors.accent,
          borderColor: pressed ? colors.accentPressed : colors.accent,
        },
        isDanger && {
          backgroundColor: pressed ? '#8C2028' : colors.danger,
          borderColor: pressed ? '#8C2028' : colors.danger,
        },
        isFilter &&
          !activeFilter && {
            backgroundColor: pressed ? colors.pressed : colors.surface,
            borderColor: colors.controlBorder,
          },
        activeFilter && {
          backgroundColor: colors.accent,
          borderColor: colors.accent,
        },
        !isPrimary &&
          !isDanger &&
          !isFilter && {
            backgroundColor: pressed ? colors.pressed : colors.surface,
            borderColor: colors.controlBorder,
          },
        disabled && { opacity: 0.45 },
      ]}
    >
      {busy && <ActivityIndicator color={foreground} size="small" />}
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
