import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from '@/shared/ui/Text';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { WorkOrder } from '../model';
import { RecordIcon } from './RecordIcon';

// Semantic status mapping for lifecycle stages (Cobalt & Steel identity).
// Color is supplementary — text always identifies the state.
function getStatusStyle(status: string): {
  color: string;
  background: string;
  barColor: string;
} {
  switch (status) {
    case 'Accepted':
      return {
        color: '#0369A1',
        background: '#F0F9FF',
        barColor: '#0284C7',
      };
    case 'En route':
      return {
        color: '#075985',
        background: '#F0F9FF',
        barColor: '#1D4ED8',
      };
    case 'On site':
      return {
        color: '#1D4ED8',
        background: '#EFF6FF',
        barColor: '#0E7490',
      };
    case 'Work completed':
      return {
        color: '#5B21B6',
        background: '#F5F3FF',
        barColor: '#7C3AED',
      };
    case 'Customer confirmed':
      return {
        color: '#047857',
        background: '#ECFDF5',
        barColor: '#059669',
      };
    default:
      // Draft, Assigned, Closed — neutral
      return {
        color: '#475569',
        background: '#F1F3F5',
        barColor: '#CBD5E1',
      };
  }
}

export function StatusLabel({ status }: { status: string }) {
  const { color, background } = getStatusStyle(status);
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text variant="label" style={{ color, flexShrink: 1 }} numberOfLines={1}>
        {status}
      </Text>
    </View>
  );
}

export function BlockedBadge({ category }: { category?: string | undefined }) {
  return (
    <View style={styles.blockedBadge}>
      <View style={styles.blockedBadgeDot} />
      <Text variant="label" style={styles.blockedBadgeText} numberOfLines={1}>
        BLOCKED{category ? `: ${category.toUpperCase()}` : ''}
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
  const isBlocked = Boolean(job.blockedState?.isBlocked);
  const { barColor } = getStatusStyle(job.status);
  const effectiveBarColor = isBlocked ? '#D97706' : barColor;
  const isActive = ['Accepted', 'En route', 'On site'].includes(job.status);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.reference}, ${job.title}, ${site}, ${asset}, ${job.status}${isBlocked ? ', Blocked' : ''}, ${due}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isActive && styles.rowActive,
        isBlocked && styles.rowBlocked,
        pressed && { backgroundColor: colors.pressed },
      ]}
    >
      {/* Left status bar */}
      <View
        style={[styles.statusBar, { backgroundColor: effectiveBarColor }]}
      />

      {/* Main content */}
      <View style={styles.content}>
        {/* Reference + status badge row */}
        <View style={styles.topRow}>
          <Text variant="label" style={styles.reference} numberOfLines={1}>
            {job.reference}
          </Text>
          <View style={styles.badgeContainer}>
            {isBlocked && (
              <BlockedBadge category={job.blockedState?.category} />
            )}
            <StatusLabel status={job.status} />
          </View>
        </View>

        {/* Job title */}
        <Text variant="recordTitle" style={styles.title} numberOfLines={2}>
          {job.title}
        </Text>

        {/* Site · Asset · Due on one contextual row */}
        <View style={styles.contextRow}>
          <RecordIcon name="site" />
          <Text variant="metadata" style={styles.contextText} numberOfLines={1}>
            {site} {asset ? `· ${asset}` : ''}
          </Text>
          <View style={styles.dueSpacer} />
          <RecordIcon name="calendar" />
          <Text
            variant="metadata"
            style={[styles.dueText, { fontVariant: ['tabular-nums'] }]}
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
    marginHorizontal: spacing.md,
    marginVertical: 4,
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    minHeight: 56,
  },
  rowActive: {
    borderColor: colors.cobaltBorder,
    backgroundColor: '#FFFFFF',
  },
  rowBlocked: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFDF5',
  },
  statusBar: {
    width: 4,
    alignSelf: 'stretch',
    flexShrink: 0,
  },
  content: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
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
    fontWeight: '600',
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  blockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.label,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    flexShrink: 1,
  },
  blockedBadgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#D97706',
    flexShrink: 0,
  },
  blockedBadgeText: {
    color: '#92400E',
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    color: colors.ink,
    fontSize: 15,
    lineHeight: 20,
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  contextText: {
    color: colors.inkSecondary,
    fontSize: 13,
    flexShrink: 1,
  },
  dueSpacer: {
    flex: 1,
  },
  dueText: {
    color: colors.inkSecondary,
    fontSize: 12,
  },
});
