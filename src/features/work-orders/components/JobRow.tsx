import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from '@/shared/ui/Text';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { WorkOrder } from '../model';
export function StatusLabel({ status }: { status: string }) {
  const tone =
    status === 'Customer confirmed'
      ? colors.success
      : ['Accepted', 'En route', 'On site'].includes(status)
        ? colors.active
        : colors.inkSecondary;
  return (
    <View style={styles.badge}>
      <View style={[styles.marker, { backgroundColor: tone }]} />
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
        pressed && { backgroundColor: colors.surface },
      ]}
    >
      <View style={styles.top}>
        <Text variant="metadata" style={styles.reference}>
          {job.reference}
        </Text>
        <StatusLabel status={job.status} />
      </View>
      <Text variant="recordTitle">{job.title}</Text>
      <Text variant="metadata" style={{ color: colors.inkSecondary }}>
        {site} · {asset}
      </Text>
      <Text variant="metadata" style={styles.due}>
        {due}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
    alignSelf: 'flex-start',
  },
  marker: { width: 6, height: 6, borderRadius: radii.label },
  reference: { color: colors.inkSecondary, fontVariant: ['tabular-nums'] },
  due: { marginTop: spacing.xs, fontVariant: ['tabular-nums'] },
});
