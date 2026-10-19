import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
import { useState } from 'react';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import {
  Section,
  Notice,
  Metadata,
  ActionRow,
  StatePanel,
} from '@/shared/ui/Operational';
import { localCommands } from '@/services';
import { useJob, useDraft } from './hooks';
import { executionHref, type ExecutionTask } from './navigation';
import { StatusLabel } from './components/JobRow';
import { dueLabel } from './agenda';
import { useWorkspace } from '../auth/SessionProvider';
import { colors as workOrderColors } from '@/shared/theme/tokens';
export function JobDetailScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const m = useWorkspace();
  const [note, setNote] = useState(draft.notes);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useDiscardGuard(note !== draft.notes);
  const open = (task: ExecutionTask) => router.push(executionHref(id, task));
  if (!data)
    return (
      <Page title="Work order" back>
        <StatePanel
          title={
            loading
              ? 'Loading job…'
              : error
                ? 'Unable to load job'
                : 'Work order unavailable'
          }
          busy={loading}
          message={
            error || 'Only assigned work in this workspace is available.'
          }
          onRetry={retry}
        />
      </Page>
    );
  const job = data.workOrder;
  return (
    <Page
      title="Work order"
      back
      footer={
        <Button label="Review completion" onPress={() => open('completion')} />
      }
    >
      <Text variant="metadata" style={{ color: workOrderColors.inkSecondary }}>
        {job.reference}
      </Text>
      <Text variant="title" accessibilityRole="header">
        {job.title}
      </Text>
      <StatusLabel status={job.status} />
      <Text variant="metadata" style={{ color: workOrderColors.inkSecondary }}>
        {dueLabel(job.dueAt, m.timezone)}
      </Text>
      <Notice>
        Mock record · lifecycle changes await approved permissions. Drafts below
        are retained in this session only.
      </Notice>
      <Section title="Site & equipment">
        <Text variant="recordTitle">
          {data.site?.name ?? 'Site unavailable'}
        </Text>
        <Text>{data.site?.address ?? 'Address unavailable'}</Text>
        <Metadata
          label="Asset"
          value={`${data.asset?.reference ?? '—'} · ${data.asset?.name ?? 'Unavailable'}`}
        />
        <ActionRow
          title="View site details"
          onPress={() =>
            router.push({ pathname: '/sites/[id]', params: { id: job.siteId } })
          }
        />
        <ActionRow
          title="View asset details"
          onPress={() =>
            router.push({
              pathname: '/assets/[id]',
              params: { id: job.assetId },
            })
          }
        />
      </Section>
      <Section title="Work instructions">
        <Text>{job.instructions}</Text>
      </Section>
      <Section title="Execution">
        <ActionRow
          title="Checklist"
          detail={`${Object.keys(draft.responses).length} responses drafted`}
          onPress={() => open('checklist')}
        />
        <ActionRow
          title="Evidence"
          detail={`${draft.evidence.length} session photos`}
          onPress={() => open('evidence')}
        />
        <ActionRow
          title="Job completion"
          detail="Review requirements and acknowledgement"
          onPress={() => open('completion')}
        />
      </Section>
      <Section title="Notes">
        <Field
          label="Work notes"
          multiline
          value={note}
          onChangeText={setNote}
        />
        <Button
          label="Save session note"
          variant="secondary"
          busy={busy}
          onPress={() => {
            setBusy(true);
            void localCommands
              .saveNote(scope, id, note)
              .then(() =>
                setMessage(
                  'Note retained for this session · not synchronized.',
                ),
              )
              .catch((e) => setMessage(String(e)))
              .finally(() => setBusy(false));
          }}
        />
        {message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      </Section>
      <Section title="Lifecycle">
        <Text>
          Draft → Assigned → Accepted → En route → On site → Work completed →
          Customer confirmed → Closed
        </Text>
        <Text variant="metadata">
          No transition is submitted in this demonstration.
        </Text>
      </Section>
      <Section title="Activity">
        <Text variant="metadata">
          No server audit history is connected. Session drafts are not audit
          events.
        </Text>
      </Section>
    </Page>
  );
}
