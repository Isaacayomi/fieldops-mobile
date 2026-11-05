import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from '@/shared/ui/Text';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { WorkOrder } from '../model';
import { RecordIcon } from './RecordIcon';

// Semantic status mapping for lifecycle stages.
// Color is supplementary — text always identifies the state.
function getStatusStyle(status: string): {
  color: string;
  background: string;
  barColor: string;
} {
  switch (status) {
    case 'Accepted':
    case 'En route':
      return {
        color: colors.active,
        background: colors.activeBackground,
        barColor: colors.active,
      };
    case 'On site':
      return {
        color: colors.onSite,
        background: colors.onSiteBackground,
        barColor: colors.onSite,
      };
    case 'Work completed':
      return {
        color: colors.success,
        background: colors.successBackground,
        barColor: colors.success,
      };
    case 'Customer confirmed':
      return {
        color: '#1B6340',
        background: '#D4F5E5',
        barColor: '#1B6340',
      };
    default:
      // Draft, Assigned, Closed — neutral
      return {
        color: colors.inkSecondary,
        background: colors.surfaceRaised,
        barColor: colors.border,
      };
  }
}

export function StatusLabel({ status }: { status: string }) {
  const { color, background } = getStatusStyle(status);
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text
        variant="label"
        style={{ color, flexShrink: 1 }}
        numberOfLines={1}
      >
        {status}
      </Text>
    </View>
  );
}

export function JobRow({
  job,
  site,
  asset,
  due,
  onPress,
}: {
  job: WorkOrder;
  site: string;
  asset: string;
  due: string;
  onPress: () => void;
}) {
  const { barColor } = getStatusStyle(job.status);
  const isActive = ['Accepted', 'En route', 'On site'].includes(job.status);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.reference}, ${job.title}, ${site}, ${asset}, ${job.status}, ${due}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isActive && styles.rowActive,
        pressed && { backgroundColor: colors.pressed },
      ]}
    >
      {/* Left status bar */}
      <View style={[styles.statusBar, { backgroundColor: barColor }]} />

      {/* Main content */}
      <View style={styles.content}>
        {/* Reference + status badge row */}
        <View style={styles.topRow}>
          <Text
            variant="label"
            style={styles.reference}
            numberOfLines={1}
          >
            {job.reference}
          </Text>
          <StatusLabel status={job.status} />
        </View>

        {/* Job title */}
        <Text variant="recordTitle" style={styles.title} numberOfLines={2}>
          {job.title}
        </Text>

        {/* Site · Asset · Due on one contextual row */}
        <View style={styles.contextRow}>
          <RecordIcon name="site" />
          <Text
            variant="metadata"
            style={styles.contextText}
            numberOfLines={1}
          >
            {site} · {asset}
          </Text>
          <View style={styles.dueSpacer} />
          <RecordIcon name="calendar" />
          <Text
            variant="metadata"
            style={[styles.contextText, { fontVariant: ['tabular-nums'] }]}
            numberOfLines={1}
          >
            {due}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    overflow: 'hidden',
  },
  rowActive: {
    backgroundColor: '#FAFEFF',
  },
  statusBar: {
    width: 3,
    alignSelf: 'stretch',
    flexShrink: 0,
  },
  content: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingLeft: spacing.md,
    gap: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  reference: {
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.label,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    flexShrink: 1,
    alignSelf: 'flex-start',
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    flexShrink: 0,
  },
  title: {
    color: colors.ink,
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  contextText: {
    color: colors.inkSecondary,
    flexShrink: 1,
  },
  dueSpacer: {
    flex: 1,
  },
});
