import { router } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Section, StatePanel } from '@/shared/ui/Operational';
import { JobRow } from '../work-orders/components/JobRow';
import { useWorkspace } from '../auth/SessionProvider';
import { dueLabel } from '../work-orders/agenda';
import type { WorkOrder, Asset } from '../work-orders/model';
import { spacing } from '@/shared/theme/tokens';

export function AssociatedWorkOrders({
  jobs,
  site,
  assets,
}: {
  jobs: readonly WorkOrder[];
  site: string;
  assets: readonly Asset[];
}) {
  const { timezone } = useWorkspace();
  return (
    <Section title={`YOUR ASSOCIATED WORK ORDERS (${jobs.length})`}>
      {!jobs.length && (
        <View style={styles.emptyContainer}>
          <StatePanel
            title="No assigned work orders"
            message="This view includes only work assigned to you in the active workspace."
          />
        </View>
      )}
      {jobs.map((job) => (
        <JobRow
          key={job.id}
          job={job}
          site={site}
          asset={
            assets.find((asset) => asset.id === job.assetId)?.reference ??
            (job.assetId ? 'Asset unavailable' : 'General site service')
          }
          due={dueLabel(job.dueAt, timezone)}
          onPress={() =>
            router.push({ pathname: '/jobs/[id]', params: { id: job.id } })
          }
        />
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    padding: spacing.md,
  },
});
