import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from '@/shared/ui/Text';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { WorkOrder } from '../model';
export function StatusLabel({ status }: { status: string }) {
  return (
    <View style={styles.badge}>
      <Text variant="metadata" style={{ color: colors.active }}>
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
      accessibilityLabel={`${job.reference}, ${job.title}, ${job.status}, ${due}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={styles.top}>
        <Text variant="metadata">{job.reference}</Text>
        <StatusLabel status={job.status} />
      </View>
      <Text variant="recordTitle">{job.title}</Text>
      <Text variant="metadata" style={{ color: colors.inkSecondary }}>
        {site} · {asset}
      </Text>
      <Text variant="metadata">{due}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    borderLeftWidth: 3,
    borderLeftColor: colors.active,
    backgroundColor: colors.surface,
    padding: spacing.md,
    gap: spacing.xs,
    marginBottom: spacing.sm,
    borderRadius: radii.container,
    overflow: 'hidden',
  },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badge: {
    backgroundColor: '#DEEAF2',
    borderRadius: radii.label,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
});
