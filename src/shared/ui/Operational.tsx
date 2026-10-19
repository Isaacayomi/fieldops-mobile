import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './Text';
import { Button } from './Button';
import { colors, radii, spacing } from '../theme/tokens';
export function Section({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.section}>
      <Text variant="section" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
export function Notice({ children }: PropsWithChildren) {
  return (
    <View style={styles.notice}>
      <Text
        variant="metadata"
        style={{
          color: colors.inkSecondary,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
export function StatePanel({
  title,
  message,
  busy,
  onRetry,
}: {
  title: string;
  message?: string;
  busy?: boolean;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.state}>
      {busy && <ActivityIndicator color={colors.accent} />}
      <Text variant="section" accessibilityRole={busy ? 'text' : 'alert'}>
        {title}
      </Text>
      {message && <Text>{message}</Text>}
      {onRetry && (
        <Button label="Retry" onPress={onRetry} variant="secondary" />
      )}
    </View>
  );
}
export function ActionRow({
  title,
  detail,
  onPress,
  disabled = false,
  selected,
}: {
  title: string;
  detail?: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{
        disabled,
        ...(selected === undefined ? {} : { selected }),
      }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        selected && { backgroundColor: colors.tint },
        disabled && { opacity: 0.5 },
        pressed && {
          backgroundColor: colors.pressed,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text variant="control">{title}</Text>
        {detail && (
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            {detail}
          </Text>
        )}
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="m9 5 7 7-7 7"
            stroke={colors.inkSecondary}
            strokeWidth={1.7}
          />
        </Svg>
      </View>
    </Pressable>
  );
}
export function Metadata({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.meta}>
      <Text variant="metadata" style={{ color: colors.inkSecondary, flex: 1 }}>
        {label}
      </Text>
      <Text variant="metadata" style={{ flex: 2 }}>
        {value}
      </Text>
    </View>
  );
}
export const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.container,
    borderColor: colors.border,
  },
  notice: {
    padding: spacing.md,
    backgroundColor: colors.tint,
    borderRadius: radii.control,
  },
  state: { paddingVertical: spacing.xl, gap: spacing.md },
  row: {
    borderRadius: radii.control,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  meta: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.xs },
});
