import { useLocalSearchParams } from 'expo-router';
import { resolveExecutionTask } from '@/features/work-orders/navigation';
import { ChecklistScreen } from '@/features/checklists/ChecklistScreen';
import { EvidenceScreen } from '@/features/evidence/EvidenceScreen';
import { CompletionScreen } from '@/features/completion/CompletionScreen';
import { EnRouteMapScreen } from '@/features/execution/EnRouteMapScreen';
import { Page } from '@/shared/layouts/Page';
import { StatePanel } from '@/shared/ui/Operational';
export default function Execution() {
  const { id, task } = useLocalSearchParams<{ id: string; task: string }>();
  const destination =
    typeof id === 'string' && id.length > 0 ? resolveExecutionTask(task) : null;
  if (destination === 'checklist') return <ChecklistScreen key={id} id={id} />;
  if (destination === 'evidence') return <EvidenceScreen key={id} id={id} />;
  if (destination === 'completion')
    return <CompletionScreen key={id} id={id} />;
  if (destination === 'en-route') return <EnRouteMapScreen key={id} id={id} />;
  if (destination === 'en-route') return <EnRouteMapScreen key={id} id={id} />;
  return (
    <Page title="Unavailable" back>
      <StatePanel title="This job screen is unavailable" />
    </Page>
  );
}
