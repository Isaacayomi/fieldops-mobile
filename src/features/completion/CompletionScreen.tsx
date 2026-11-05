import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import {
  Section,
  ActionRow,
  StatePanel,
  Metadata,
} from '@/shared/ui/Operational';
import { useJob, useDraft } from '../work-orders/hooks';
import { executionHref } from '../work-orders/navigation';
import { validateResponse } from '../checklists/validation';
import { localCommands } from '@/services';
import { SignaturePad } from './SignaturePad';
import { StatusLabel } from '../work-orders/components/JobRow';
import { colors, spacing } from '@/shared/theme/tokens';

export function CompletionScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const [signing, setSigning] = useState(false);

  if (!data)
    return (
      <Page title="Job completion" back>
        <StatePanel
          title={loading ? 'Loading requirements…' : 'Requirements unavailable'}
          message={error}
          busy={loading}
          onRetry={retry}
        />
      </Page>
    );

  const required = data.checklist?.items.filter((i) => i.required) ?? [];
  const missing = required.filter((i) =>
    validateResponse(i, draft.responses[i.id]),
  );
  const checklistComplete = required.length > 0 && missing.length === 0;
  const open = (task: 'checklist' | 'evidence') =>
    router.push(executionHref(id, task));

  return (
    <Page title={data.workOrder.reference} subtitle="Completion review" back>
      {/* Job header block */}
      <View style={styles.headerBlock}>
        <Text variant="recordTitle" style={styles.jobTitle}>
          {data.workOrder.title}
        </Text>
        <View style={styles.statusRow}>
          <StatusLabel status={data.workOrder.status} />
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            {data.site?.name ?? 'Site unavailable'}
          </Text>
        </View>
      </View>

      {/* Asset and site summary */}
      <Section title="EQUIPMENT CONTEXT">
        <Metadata label="Site" value={data.site?.name ?? 'Site unavailable'} />
        <Metadata
          label="Asset"
          value={
            data.asset
              ? `${data.asset.reference} · ${data.asset.name}`
              : 'Asset unavailable'
          }
        />
      </Section>

      {/* Requirements review */}
      <Section title="EXECUTION REQUIREMENTS">
        <ActionRow
          title="Checklist inspection"
          detail={
            data.checklist
              ? `${required.length - missing.length} of ${required.length} required items answered${checklistComplete ? ' · Complete' : ''}`
              : 'Checklist unavailable'
          }
          onPress={() => open('checklist')}
        />
        <ActionRow
          title="Visual evidence"
          detail={
            draft.evidence.length > 0
              ? `${draft.evidence.length} photo${draft.evidence.length !== 1 ? 's' : ''} captured`
              : 'No photos captured yet'
          }
          onPress={() => open('evidence')}
        />
        <View style={styles.notesRow}>
          <Text variant="metadata" style={{ color: colors.inkSecondary, flex: 1 }}>
            Work notes
          </Text>
          <Text variant="metadata" style={{ color: colors.ink, flex: 2 }}>
            {draft.notes || 'None recorded'}
          </Text>
        </View>
      </Section>

      {/* Completion CTA */}
      <View style={styles.actionBlock}>
        <Button label="Mark work completed" disabled onPress={() => {}} />
        <Text variant="metadata" style={styles.helperText}>
          Completion transition is disabled pending approved business rules.
        </Text>
      </View>

      {/* Customer acknowledgement */}
      <Section title="CUSTOMER ACKNOWLEDGEMENT">
        <View style={styles.acknowledgementBody}>
          {signing ? (
            <SignaturePad
              onCancel={() => setSigning(false)}
              onSave={async (paths) => {
                await localCommands.saveSignature(scope, id, paths);
                setSigning(false);
              }}
            />
          ) : (
            <>
              <View style={styles.signatureStatusRow}>
                <View
                  style={[
                    styles.signatureIndicator,
                    draft.signature.length > 0 &&
                      styles.signatureIndicatorCaptured,
                  ]}
                />
                <Text variant="body" style={{ color: colors.ink }}>
                  {draft.signature.length
                    ? 'Customer signature captured for this session'
                    : 'No customer signature captured'}
                </Text>
              </View>
              <Button
                label={
                  draft.signature.length
                    ? 'Re-capture signature'
                    : 'Capture signature'
                }
                variant="secondary"
                onPress={() => setSigning(true)}
              />
            </>
          )}
        </View>
      </Section>

      <View style={styles.actionBlock}>
        <Button
          label="Confirm customer acknowledgement"
          disabled
          onPress={() => {}}
        />
        <Text variant="metadata" style={styles.helperText}>
          Acknowledgement confirmation is disabled pending final policy approval.
        </Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    gap: spacing.xs + 2,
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
  notesRow: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  actionBlock: {
    gap: spacing.xs,
  },
  helperText: {
    color: colors.inkMuted,
    textAlign: 'center',
    fontSize: 12,
  },
  acknowledgementBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  signatureStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  signatureIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  signatureIndicatorCaptured: {
    backgroundColor: colors.success,
  },
});
