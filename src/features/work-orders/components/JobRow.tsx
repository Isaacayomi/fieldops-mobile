import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from '@/shared/ui/Text';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { WorkOrder } from '../model';
import { RecordIcon } from './RecordIcon';

export function StatusLabel({ status }: { status: string }) {
  const active = ['Accepted', 'En route', 'On site'].includes(status);
  const tone =
    status === 'Customer confirmed'
      ? colors.success
      : active
        ? colors.active
        : colors.inkSecondary;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: active ? colors.tint : colors.pressed },
      ]}
    >
      <Text variant="metadata" style={{ color: tone, flexShrink: 1 }}>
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.reference}, ${job.title}, ${site}, ${asset}, ${job.status}, ${due}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: colors.pressed },
      ]}
    >
      <View style={styles.top}>
        <Text variant="metadata" style={styles.reference}>
          {job.reference}
        </Text>
        <StatusLabel status={job.status} />
      </View>
      <View style={styles.contextRow}>
        <Text variant="recordTitle" style={{ flex: 1 }}>
          {job.title}
        </Text>
        <RecordIcon name="chevron" />
      </View>
      <View style={styles.contextRow}>
        <RecordIcon name="site" />
        <Text variant="metadata" style={styles.context}>
          {site} · {asset}
        </Text>
      </View>
      <View style={styles.contextRow}>
        <RecordIcon name="calendar" />
        <Text
          variant="metadata"
          style={[styles.context, { fontVariant: ['tabular-nums'] }]}
        >
          {due}
        </Text>
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.container,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badge: {
    borderRadius: radii.label,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    flexShrink: 1,
    alignSelf: 'flex-start',
  },
  reference: { color: colors.inkSecondary, fontVariant: ['tabular-nums'] },
  context: { color: colors.inkSecondary, flex: 1 },
  contextRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
