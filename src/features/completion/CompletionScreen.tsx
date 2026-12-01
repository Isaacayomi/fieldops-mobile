import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { useToast } from '@/shared/ui/ToastProvider';
import { Section, ActionRow, StatePanel } from '@/shared/ui/Operational';
import { useJob, useDraft } from '../work-orders/hooks';
import { executionHref } from '../work-orders/navigation';
import { validateResponse } from '../checklists/validation';
import { technicianService, localCommands } from '@/services';
import { SignaturePad } from './SignaturePad';
import { StatusLabel } from '../work-orders/components/JobRow';
import { colors, radii, spacing } from '@/shared/theme/tokens';

export function CompletionScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const toast = useToast();

  const [signing, setSigning] = useState(false);
  const [customerUnavailable, setCustomerUnavailable] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [completionMessage, setCompletionMessage] = useState<string | null>(
    null,
  );
  const [signatureSaved, setSignatureSaved] = useState(
    draft.signature.length > 0,
  );
  const [signerInfo, setSignerInfo] = useState<{
    name: string;
    role: string;
  } | null>(null);

  if (!data) {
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
  }

  const job = data.workOrder;
  const required = data.checklist?.items.filter((i) => i.required) ?? [];
  const missing = required.filter((i) =>
    validateResponse(i, draft.responses[i.id]),
  );
  const checklistComplete = required.length === 0 || missing.length === 0;

  const open = (task: 'checklist' | 'evidence') =>
    router.push(executionHref(id, task));

  // Handler to mark work completed
  const handleMarkWorkCompleted = async () => {
    if (!checklistComplete) {
      setCompletionMessage(
        'Please complete all required checklist items before marking work completed.',
      );
      return;
    }
    setCompleting(true);
    setCompletionMessage(null);
    try {
      await technicianService.updateStatus(scope, id, 'Work completed');
      await retry();
      setCompletionMessage(
        'Work marked completed. Proceed with customer acknowledgement below.',
      );
      toast.success('Work marked completed');
    } catch (err: any) {
      const msg = err.message || 'Failed to complete work order.';
      setCompletionMessage(msg);
      toast.error(msg);
    } finally {
      setCompleting(false);
    }
  };

  // Handler to submit signature
  const handleSaveSignature = async (
    paths: readonly string[],
    name: string,
    role: string,
    svg: string,
  ) => {
    await localCommands.saveSignature(scope, id, paths);
    try {
      await technicianService.submitSignature(scope, id, name, role, svg);
      if (job.status === 'Work completed') {
        await technicianService.updateStatus(scope, id, 'Customer confirmed');
      }
      setSignerInfo({ name, role });
      setSignatureSaved(true);
      setSigning(false);
      setCompletionMessage(
        'Customer signature recorded and work order confirmed.',
      );
      toast.success('Customer signature recorded');
      await retry();
    } catch (err: any) {
      const msg =
        err?.message || 'Unable to submit customer signature to server.';
      setCompletionMessage(msg);
      toast.error(msg);
    }
  };

  return (
    <Page
      title={job.reference}
      subtitle="Work Completion & Customer Sign-Off"
      back
    >
      {/* Header Block */}
      <View style={styles.headerBlock}>
        <Text variant="recordTitle" style={styles.jobTitle}>
          {job.title}
        </Text>
        <View style={styles.statusRow}>
          <StatusLabel status={job.status} />
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            {data.site?.name ?? 'Site unavailable'}
          </Text>
        </View>
      </View>

      {/* Completion message banner */}
      {completionMessage ? (
        <View style={styles.messageBanner}>
          <Text variant="metadata" style={{ color: colors.ink }}>
            {completionMessage}
          </Text>
        </View>
      ) : null}

      {/* Execution Readiness Summary */}
      <Section title="EXECUTION READINESS">
        <ActionRow
          title="Inspection Checklist"
          detail={
            data.checklist
              ? checklistComplete
                ? `All ${required.length} required items complete ✓`
                : `${required.length - missing.length} of ${required.length} required items answered · Needs completion`
              : 'No checklist definition'
          }
          onPress={() => open('checklist')}
        />

        <ActionRow
          title="Visual Evidence"
          detail={
            draft.evidence.length > 0
              ? `${draft.evidence.length} photos captured (${draft.evidence.filter((e) => e.context === 'Before').length} Before, ${draft.evidence.filter((e) => e.context === 'After').length} After)`
              : 'No photos captured yet'
          }
          onPress={() => open('evidence')}
        />

        <View style={styles.notesRow}>
          <Text
            variant="metadata"
            style={{ color: colors.inkSecondary, width: 90 }}
          >
            Work notes
          </Text>
          <Text variant="metadata" style={{ color: colors.ink, flex: 1 }}>
            {draft.notes || 'No work notes recorded'}
          </Text>
        </View>
      </Section>

      {/* STAGE 1: Mark Work Completed (Shown when On site) */}
      {job.status === 'On site' && (
        <View style={styles.stageCard}>
          <View style={styles.stageHeader}>
            <Text variant="section" style={styles.stageSubtitle}>
              STEP 1 OF 2
            </Text>
            <Text variant="recordTitle" style={styles.stageTitle}>
              Mark Field Work Completed
            </Text>
            <Text variant="metadata" style={styles.stageDesc}>
              Certifies that all physical tasks, tests, and checklist
              inspections are finished.
            </Text>
          </View>

          <Button
            label="Mark Work Completed"
            busy={completing}
            disabled={!checklistComplete}
            onPress={() => void handleMarkWorkCompleted()}
          />

          {!checklistComplete && (
            <Text variant="metadata" style={styles.disabledHelper}>
              Answer all {required.length} required checklist questions to
              enable work completion.
            </Text>
          )}
        </View>
      )}

      {/* STAGE 2: Customer Sign-Off (Shown when Work completed or already signed) */}
      {(job.status === 'Work completed' ||
        job.status === 'Customer confirmed' ||
        signatureSaved) && (
        <Section title="CUSTOMER ACKNOWLEDGEMENT & SIGN-OFF">
          <View style={styles.signOffContainer}>
            {signatureSaved ? (
              <View style={styles.signatureConfirmedCard}>
                <View style={styles.confirmedHeader}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M20 6 9 17l-5-5"
                      stroke="#047857"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                  <Text variant="recordTitle" style={styles.confirmedTitle}>
                    Customer Signature Recorded
                  </Text>
                </View>

                {signerInfo ? (
                  <View style={styles.signerDetails}>
                    <Text
                      variant="metadata"
                      style={{ color: colors.inkSecondary }}
                    >
                      Signer:{' '}
                      <Text
                        variant="metadata"
                        style={{ color: colors.ink, fontWeight: '600' }}
                      >
                        {signerInfo.name}
                      </Text>
                    </Text>
                    <Text
                      variant="metadata"
                      style={{ color: colors.inkSecondary }}
                    >
                      Title:{' '}
                      <Text
                        variant="metadata"
                        style={{ color: colors.ink, fontWeight: '600' }}
                      >
                        {signerInfo.role}
                      </Text>
                    </Text>
                  </View>
                ) : (
                  <Text
                    variant="metadata"
                    style={{ color: colors.inkSecondary }}
                  >
                    Digital signature captured on device and recorded in work
                    order audit trail.
                  </Text>
                )}

                <Button
                  label="Re-capture Signature"
                  variant="secondary"
                  onPress={() => {
                    setSignatureSaved(false);
                    setSigning(true);
                  }}
                />
              </View>
            ) : signing ? (
              <SignaturePad
                onCancel={() => setSigning(false)}
                onSave={handleSaveSignature}
              />
            ) : (
              <View style={styles.signOffChoices}>
                {/* Option 1: Customer Present */}
                <View style={styles.choiceCard}>
                  <Text variant="recordTitle" style={styles.choiceTitle}>
                    Customer Available On Site
                  </Text>
                  <Text variant="metadata" style={styles.choiceDesc}>
                    Obtain name, title, and digital finger signature from the
                    authorized client representative.
                  </Text>
                  <Button
                    label="Capture Customer Signature"
                    onPress={() => {
                      setCustomerUnavailable(false);
                      setSigning(true);
                    }}
                  />
                </View>

                {/* Option 2: Customer Unavailable */}
                <View style={styles.choiceCard}>
                  <Text variant="recordTitle" style={styles.choiceTitle}>
                    Customer Unavailable / Off-Site
                  </Text>
                  <Text variant="metadata" style={styles.choiceDesc}>
                    If no client supervisor is present, the work order remains
                    at Work Completed for office follow-up.
                  </Text>
                  <Button
                    label={
                      customerUnavailable
                        ? 'Customer Unavailable (Selected)'
                        : 'Mark Customer Unavailable'
                    }
                    variant="secondary"
                    onPress={() => setCustomerUnavailable(true)}
                  />

                  {customerUnavailable && (
                    <View style={styles.unavailableNotice}>
                      <Text variant="metadata" style={{ color: colors.ink }}>
                        Customer unavailable on site. Work order remains safely
                        at Work Completed. Dispatch will coordinate remote
                        verification.
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </View>
        </Section>
      )}

      {/* Finished Summary Button */}
      <View style={styles.doneBlock}>
        <Button
          label="Return to Assigned Work Orders"
          variant="secondary"
          onPress={() => router.replace('/today')}
        />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  jobTitle: {
    color: colors.ink,
    fontSize: 18,
    lineHeight: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  messageBanner: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: radii.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  notesRow: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  stageCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.container,
    borderWidth: 1.5,
    borderColor: colors.cobaltBorder,
    padding: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  stageHeader: {
    gap: 4,
  },
  stageSubtitle: {
    color: colors.cobalt,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  stageTitle: {
    color: colors.ink,
    fontSize: 17,
  },
  stageDesc: {
    color: colors.inkSecondary,
    lineHeight: 18,
  },
  disabledHelper: {
    color: colors.inkMuted,
    textAlign: 'center',
    fontSize: 12,
  },
  signOffContainer: {
    padding: spacing.md,
    gap: spacing.md,
  },
  signOffChoices: {
    gap: spacing.md,
  },
  choiceCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.container,
    padding: spacing.md,
    gap: spacing.sm,
  },
  choiceTitle: {
    color: colors.ink,
  },
  choiceDesc: {
    color: colors.inkSecondary,
    lineHeight: 18,
  },
  unavailableNotice: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: radii.control,
    padding: spacing.sm,
    marginTop: spacing.xs,
  },
  signatureConfirmedCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    borderRadius: radii.container,
    padding: spacing.lg,
    gap: spacing.md,
  },
  confirmedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confirmedTitle: {
    color: '#065F46',
    fontWeight: '700',
  },
  signerDetails: {
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: '#D1FAE5',
    paddingTop: spacing.xs,
  },
  doneBlock: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
});
