import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import {
  Section,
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
import { colors, spacing } from '@/shared/theme/tokens';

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
  const checklistResponses = Object.keys(draft.responses).length;
  const evidenceCount = draft.evidence.length;

  return (
    <Page
      title="Work order"
      back
      footer={
        <Button
          label="Review completion"
          onPress={() => open('completion')}
        />
      }
    >
      {/* Job header block */}
      <View style={styles.jobHeader}>
        <Text variant="metadata" style={{ color: colors.inkMuted }}>
          {job.reference}
        </Text>
        <Text
          variant="title"
          accessibilityRole="header"
          style={styles.jobTitle}
        >
          {job.title}
        </Text>
        <View style={styles.statusRow}>
          <StatusLabel status={job.status} />
          <Text
            variant="metadata"
            style={{ color: colors.inkSecondary }}
          >
            {dueLabel(job.dueAt, m.timezone)}
          </Text>
        </View>
      </View>

      {/* Site & equipment */}
      <Section title="Site & equipment">
        <Metadata
          label="Site"
          value={data.site?.name ?? 'Site unavailable'}
        />
        <Metadata
          label="Address"
          value={data.site?.address ?? 'Address unavailable'}
        />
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

      {/* Work instructions */}
      <Section title="Work instructions">
        <View style={styles.instructionsBody}>
          <Text variant="body" style={{ color: colors.ink }}>
            {job.instructions}
          </Text>
        </View>
      </Section>

      {/* Execution */}
      <Section title="Execution">
        <ActionRow
          title="Checklist"
          detail={
            checklistResponses > 0
              ? `${checklistResponses} response${checklistResponses !== 1 ? 's' : ''} drafted`
              : 'No responses yet'
          }
          onPress={() => open('checklist')}
        />
        <ActionRow
          title="Evidence"
          detail={
            evidenceCount > 0
              ? `${evidenceCount} session photo${evidenceCount !== 1 ? 's' : ''}`
              : 'No photos captured'
          }
          onPress={() => open('evidence')}
        />
        <ActionRow
          title="Job completion"
          detail="Review requirements and acknowledgement"
          onPress={() => open('completion')}
        />
      </Section>

      {/* Notes */}
      <Section title="Notes">
        <View style={styles.notesBody}>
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
          {message && (
            <Text
              variant="metadata"
              style={{ color: colors.inkSecondary }}
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          )}
        </View>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  jobHeader: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  jobTitle: {
    color: colors.ink,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  instructionsBody: {
    padding: spacing.lg,
  },
  notesBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});
