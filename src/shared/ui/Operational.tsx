import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './Text';
import { Button } from './Button';
import { colors, radii, spacing } from '../theme/tokens';

// Section: uses a datum-style label header + ruled content, no surrounding card.
// Content appears directly on the background with only internal dividers.
export function Section({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text
          variant="section"
          accessibilityRole="header"
          style={styles.sectionLabel}
        >
          {title.toUpperCase()}
        </Text>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

// Notice: used for informational banners (offline, warnings, etc.)
export function Notice({ children }: PropsWithChildren) {
  return (
    <View style={styles.notice}>
      <Text
        variant="metadata"
        style={{ color: colors.inkSecondary }}
      >
        {children}
      </Text>
    </View>
  );
}

// StatePanel: loading, empty, and error states.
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
      <Text variant="recordTitle" accessibilityRole={busy ? 'text' : 'alert'}>
        {title}
      </Text>
      {message && (
        <Text variant="metadata" style={{ color: colors.inkSecondary }}>
          {message}
        </Text>
      )}
      {onRetry && (
        <Button label="Retry" onPress={onRetry} variant="secondary" />
      )}
    </View>
  );
}

// ActionRow: a tappable navigation row with title, optional detail, and chevron.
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
        selected && { backgroundColor: colors.accentSubtle },
        disabled && { opacity: 0.45 },
        pressed && { backgroundColor: colors.pressed },
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="control" style={{ color: colors.ink }}>
          {title}
        </Text>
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
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path
            d="m9 5 7 7-7 7"
            stroke={colors.inkMuted}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </Pressable>
  );
}

// Metadata: a label/value row for record detail panels.
export function Metadata({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.meta}>
      <Text variant="metadata" style={{ color: colors.inkSecondary, flex: 1 }}>
        {label}
      </Text>
      <Text variant="metadata" style={{ flex: 2, color: colors.ink }}>
        {value}
      </Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  section: {
    gap: 0,
  },
  sectionHeader: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 0,
  },
  sectionLabel: {
    color: colors.inkMuted,
    letterSpacing: 0.8,
  },
  sectionBody: {
    backgroundColor: colors.surface,
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  notice: {
    padding: spacing.md,
    backgroundColor: colors.accentSubtle,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  state: {
    paddingVertical: spacing.xl,
    gap: spacing.md,
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  meta: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
