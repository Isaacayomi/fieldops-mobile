import { router } from 'expo-router';
import { Section, StatePanel } from '@/shared/ui/Operational';
import { JobRow } from '../work-orders/components/JobRow';
import { useWorkspace } from '../auth/SessionProvider';
import { dueLabel } from '../work-orders/agenda';
import type { WorkOrder, Asset } from '../work-orders/model';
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
    <Section title="Your associated work orders">
      {!jobs.length && (
        <StatePanel
          title="No assigned work orders"
          message="This view includes only work assigned to you in the active workspace."
        />
      )}
      {jobs.map((job) => (
        <JobRow
          key={job.id}
          job={job}
          site={site}
          asset={
            assets.find((asset) => asset.id === job.assetId)?.reference ??
            'Asset unavailable'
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
