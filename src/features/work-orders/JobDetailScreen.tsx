import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { router, useFocusEffect } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { useToast } from '@/shared/ui/ToastProvider';
import {
  Section,
  Metadata,
  ActionRow,
  StatePanel,
} from '@/shared/ui/Operational';
import { technicianService, localCommands } from '@/services';
import { useJob, useDraft } from './hooks';
import { executionHref, type ExecutionTask } from './navigation';
import { StatusLabel, BlockedBadge } from './components/JobRow';
import { dueLabel } from './agenda';
import { useWorkspace } from '../auth/SessionProvider';
import { colors, radii, spacing, touchTargets } from '@/shared/theme/tokens';
import type { BlockedCategory, LifecycleStatus } from './model';

const BLOCKED_CATEGORIES: BlockedCategory[] = [
  'Access',
  'Parts',
  'Safety',
  'Equipment',
  'Other',
];

export function JobDetailScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const m = useWorkspace();
  const toast = useToast();

  useFocusEffect(
    useCallback(() => {
      retry();
    }, [retry]),
  );

  const [note, setNote] = useState(draft.notes);
  const [noteMessage, setNoteMessage] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Transition & Blocker action states
  const [transitioning, setTransitioning] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Blocker Report Modal
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockCategory, setBlockCategory] = useState<BlockedCategory>('Access');
  const [blockNotes, setBlockNotes] = useState('');
  const [submittingBlock, setSubmittingBlock] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const open = (task: ExecutionTask) => router.push(executionHref(id, task));

  if (!data) {
    return (
      <Page title="Work order" back>
        <StatePanel
          title={
            loading
              ? 'Loading job details…'
              : error
                ? 'Unable to load work order'
                : 'Work order unavailable'
          }
          busy={loading}
          message={
            error || 'Only assigned work in this workspace is accessible.'
          }
          onRetry={retry}
        />
      </Page>
    );
  }

  const job = data.workOrder;
  const isBlocked = Boolean(job.blockedState?.isBlocked);
  const checklistItems = data.checklist?.items ?? [];
  const totalChecklistCount = checklistItems.length;
  const answeredChecklistCount = checklistItems.filter((item) => {
    const r = draft.responses[item.id];
    if (!r) return false;
    return r.type === 'text' ? r.value.trim() !== '' : r.value !== null;
  }).length;
  const evidenceCount = draft.evidence.length;
  const beforeCount = draft.evidence.filter(
    (e) => e.context === 'Before',
  ).length;
  const afterCount = draft.evidence.filter((e) => e.context === 'After').length;

  // Lifecycle Progression Handler
  const handleAdvanceStatus = async (nextStatus: LifecycleStatus) => {
    setActionError(null);
    setTransitioning(true);
    try {
      await technicianService.updateStatus(scope, id, nextStatus);
      await retry();
      toast.success(`Work order updated to ${nextStatus}`);
      if (nextStatus === 'En route') {
        open('en-route');
      }
    } catch (err: any) {
      const msg = err.message || 'Failed to update work order status.';
      setActionError(msg);
      toast.error(msg);
    } finally {
      setTransitioning(false);
    }
  };

  // Submit Blocker Report Handler
  const handleSubmitBlock = async () => {
    if (!blockNotes.trim()) {
      setBlockError('Please describe the reason for the operational block.');
      return;
    }
    setBlockError(null);
    setSubmittingBlock(true);
    try {
      await technicianService.reportBlocked(
        scope,
        id,
        blockCategory,
        blockNotes.trim(),
      );
      setShowBlockModal(false);
      setBlockNotes('');
      await retry();
      toast.success('Operational blocker reported to dispatch');
    } catch (err: any) {
      const msg = err.message || 'Failed to submit blocker report.';
      setBlockError(msg);
      toast.error(msg);
    } finally {
      setSubmittingBlock(false);
    }
  };

  // Determine Primary Lifecycle Footer Action
  const renderPrimaryAction = () => {
    switch (job.status) {
      case 'Assigned':
        return (
          <Button
            label="Accept Assignment"
            busy={transitioning}
            onPress={() => void handleAdvanceStatus('Accepted')}
          />
        );
      case 'Accepted':
        return (
          <Button
            label="Start Travel (En Route)"
            busy={transitioning}
            onPress={() => void handleAdvanceStatus('En route')}
          />
        );
      case 'En route':
        return (
          <View style={{ gap: 8 }}>
            <Button
              label="Open En Route Map"
              onPress={() => open('en-route')}
            />
            <Button
              label="Confirm Arrival On Site"
              variant="secondary"
              busy={transitioning}
              onPress={() => void handleAdvanceStatus('On site')}
            />
          </View>
        );
      case 'On site':
        return (
          <Button
            label="Review & Complete Work"
            onPress={() => open('completion')}
          />
        );
      case 'Work completed':
        return (
          <Button
            label="Proceed to Customer Sign-Off"
            onPress={() => open('completion')}
          />
        );
      case 'Customer confirmed':
        return (
          <Button
            label="Customer Sign-Off Complete"
            disabled
            onPress={() => {}}
          />
        );
      case 'Closed':
        return <Button label="Work Order Closed" disabled onPress={() => {}} />;
      default:
        return null;
    }
  };

  return (
    <Page title="Work order" back footer={renderPrimaryAction()}>
      {/* Action Error Banner */}
      {actionError && (
        <View style={styles.errorBanner}>
          <Text variant="metadata" style={{ color: '#B91C1C' }}>
            {actionError}
          </Text>
        </View>
      )}

      {/* Operational Block Banner */}
      {isBlocked && (
        <View style={styles.blockedAlertCard}>
          <View style={styles.blockedAlertHeader}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"
                stroke="#D97706"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M12 9v4M12 17h.01"
                stroke="#D97706"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text variant="recordTitle" style={styles.blockedAlertTitle}>
              OPERATIONAL BLOCK ACTIVE:{' '}
              {job.blockedState?.category?.toUpperCase()}
            </Text>
          </View>
          <Text variant="body" style={styles.blockedAlertNotes}>
            {job.blockedState?.notes || 'No description provided.'}
          </Text>
          <View style={styles.blockedAlertFooter}>
            <Text variant="label" style={styles.blockedAlertGuidance}>
              Reported to operations. Only dispatchers or managers can clear an
              active block.
            </Text>
          </View>
        </View>
      )}

      {/* Job Identification Header */}
      <View style={styles.jobHeader}>
        <View style={styles.refRow}>
          <Text variant="label" style={styles.referenceText}>
            {job.reference}
          </Text>
          <View style={styles.headerBadges}>
            {isBlocked && (
              <BlockedBadge category={job.blockedState?.category} />
            )}
            <StatusLabel status={job.status} />
          </View>
        </View>

        <Text
          variant="title"
          accessibilityRole="header"
          style={styles.jobTitle}
        >
          {job.title}
        </Text>

        <View style={styles.dueRow}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM16 2v4M8 2v4M3 10h18"
              stroke={colors.inkSecondary}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text variant="metadata" style={styles.dueText}>
            {dueLabel(job.dueAt, m.timezone)}
          </Text>
        </View>
      </View>

      {/* Lifecycle Status Progression Banner */}
      <View style={styles.lifecycleCard}>
        <View style={styles.lifecycleStatusStep}>
          <Text variant="label" style={styles.lifecycleLabel}>
            CURRENT STAGE
          </Text>
          <Text variant="recordTitle" style={styles.lifecycleStatusText}>
            {job.status}
          </Text>
        </View>

        {/* Quick action for active status */}
        {!isBlocked &&
          ['Assigned', 'Accepted', 'En route', 'On site'].includes(
            job.status,
          ) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Report operational blocker"
              onPress={() => setShowBlockModal(true)}
              style={({ pressed }) => [
                styles.reportBlockTrigger,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text variant="label" style={styles.reportBlockTriggerText}>
                ⚠️ Report Blocker
              </Text>
            </Pressable>
          )}
      </View>

      {/* Execution Actions Hub (Active during On Site or Work Completed) */}
      <Section title="EXECUTION WORKFLOW">
        <ActionRow
          title="Inspection Checklist"
          detail={
            data.checklist
              ? `${answeredChecklistCount} of ${totalChecklistCount} items answered`
              : 'No checklist attached'
          }
          onPress={() => open('checklist')}
        />
        <ActionRow
          title="Photo Evidence"
          detail={
            evidenceCount > 0
              ? `${beforeCount} Before · ${afterCount} After photos`
              : 'Capture Before & After photos'
          }
          onPress={() => open('evidence')}
        />
        <ActionRow
          title="Completion & Customer Sign-Off"
          detail={
            job.status === 'Customer confirmed'
              ? 'Confirmed by customer'
              : job.status === 'Work completed'
                ? 'Work completed · Awaiting sign-off'
                : 'Review requirements and sign-off'
          }
          onPress={() => open('completion')}
        />
      </Section>

      {/* Site & Equipment Details */}
      <Section title="SITE & EQUIPMENT">
        <Metadata
          label="Site Name"
          value={data.site?.name ?? 'Site unavailable'}
        />
        <Metadata
          label="Address"
          value={data.site?.address ?? 'Address unavailable'}
        />
        <Metadata
          label="Asset Equipment"
          value={
            data.asset
              ? `${data.asset.reference} · ${data.asset.name}`
              : job.assetId
                ? 'Asset unavailable'
                : 'None (General site service)'
          }
        />
        <View style={styles.facilityNavRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View site facility details"
            onPress={() =>
              router.push({
                pathname: '/sites/[id]',
                params: { id: job.siteId },
              })
            }
            style={styles.facilityLinkButton}
          >
            <Text variant="control" style={styles.facilityLinkText}>
              Facility Details →
            </Text>
          </Pressable>
          {job.assetId ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View asset equipment context"
              onPress={() =>
                router.push({
                  pathname: '/assets/[id]',
                  params: { id: job.assetId! },
                })
              }
              style={styles.facilityLinkButton}
            >
              <Text variant="control" style={styles.facilityLinkText}>
                Asset History →
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Section>

      {/* Work Instructions */}
      <Section title="WORK INSTRUCTIONS">
        <View style={styles.instructionsContainer}>
          <Text variant="body" style={styles.instructionsText}>
            {job.instructions || 'No specific instructions provided.'}
          </Text>
        </View>
      </Section>

      {/* Field Session Notes */}
      <Section title="SESSION WORK NOTES">
        <View style={styles.notesContainer}>
          <Field
            label="Field Observations"
            multiline
            value={note}
            onChangeText={setNote}
          />
          <Button
            label="Save Session Note"
            variant="secondary"
            busy={savingNote}
            onPress={() => {
              setSavingNote(true);
              setNoteMessage('');
              void localCommands
                .saveNote(scope, id, note)
                .then(() => {
                  setNoteMessage('Note retained on device for this session.');
                  toast.success('Work note saved');
                })
                .catch((e) => {
                  setNoteMessage(String(e));
                  toast.error('Failed to save work note');
                })
                .finally(() => setSavingNote(false));
            }}
          />
          {noteMessage ? (
            <Text
              variant="metadata"
              style={{ color: colors.inkSecondary }}
              accessibilityLiveRegion="polite"
            >
              {noteMessage}
            </Text>
          ) : null}
        </View>
      </Section>

      {/* Blocker Reporting Sheet / Modal */}
      <Modal
        visible={showBlockModal}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowBlockModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!submittingBlock) setShowBlockModal(false);
            }}
            accessibilityRole="button"
            accessibilityLabel="Dismiss blocker modal"
          />
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text variant="recordTitle" style={{ color: colors.ink }}>
                Report Operational Blocker
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close modal"
                onPress={() => setShowBlockModal(false)}
                style={styles.modalCloseBtn}
                hitSlop={8}
              >
                <Icon name="close" color={colors.inkSecondary} size={18} />
              </Pressable>
            </View>

            <ScrollView
              style={{ maxHeight: 400 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text variant="metadata" style={styles.modalIntro}>
                Alert dispatch to an impediment preventing continuation. Once
                reported, only dispatchers or managers can clear the block.
              </Text>

              {blockError && (
                <View style={styles.modalErrorBanner}>
                  <Text variant="metadata" style={{ color: '#B91C1C' }}>
                    {blockError}
                  </Text>
                </View>
              )}

              <Text variant="label" style={styles.modalFieldLabel}>
                BLOCK CATEGORY
              </Text>
              <View style={styles.categoryGrid}>
                {BLOCKED_CATEGORIES.map((cat) => {
                  const isSelected = blockCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setBlockCategory(cat)}
                      style={[
                        styles.categoryPill,
                        isSelected && styles.categoryPillSelected,
                      ]}
                    >
                      <Text
                        variant="label"
                        style={[
                          styles.categoryPillText,
                          isSelected && styles.categoryPillTextSelected,
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Field
                label="Blocker Reason / Impediment Details"
                multiline
                value={blockNotes}
                onChangeText={setBlockNotes}
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <Button
                label="Submit Blocker Report"
                variant="danger"
                busy={submittingBlock}
                onPress={() => void handleSubmitBlock()}
              />
              <Button
                label="Cancel"
                variant="secondary"
                disabled={submittingBlock}
                onPress={() => setShowBlockModal(false)}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.container,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  blockedAlertCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radii.container,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  blockedAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  blockedAlertTitle: {
    color: '#92400E',
    fontWeight: '700',
    fontSize: 14,
  },
  blockedAlertNotes: {
    color: '#78350F',
    fontSize: 13,
    marginTop: 2,
  },
  blockedAlertFooter: {
    marginTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#FEF3C7',
    paddingTop: 4,
  },
  blockedAlertGuidance: {
    color: '#B45309',
    fontSize: 11,
  },
  jobHeader: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  referenceText: {
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  jobTitle: {
    color: colors.ink,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  dueText: {
    color: colors.inkSecondary,
    fontSize: 13,
  },
  lifecycleCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  lifecycleStatusStep: {
    gap: 2,
  },
  lifecycleLabel: {
    color: colors.inkMuted,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  lifecycleStatusText: {
    color: colors.cobalt,
    fontWeight: '700',
    fontSize: 16,
  },
  reportBlockTrigger: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  reportBlockTriggerText: {
    color: '#92400E',
    fontWeight: '700',
    fontSize: 12,
  },
  facilityNavRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  facilityLinkButton: {
    minHeight: touchTargets.minLogicalUnits,
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  facilityLinkText: {
    color: colors.cobalt,
    fontWeight: '600',
    fontSize: 13,
  },
  instructionsContainer: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.control,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  instructionsText: {
    color: colors.ink,
    lineHeight: 22,
  },
  notesContainer: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 16,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalIntro: {
    color: colors.inkSecondary,
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  modalErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.control,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  modalFieldLabel: {
    color: colors.inkMuted,
    fontSize: 11,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  categoryPill: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  categoryPillSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.cobalt,
  },
  categoryPillText: {
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  categoryPillTextSelected: {
    color: colors.cobalt,
    fontWeight: '700',
  },
  modalActions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
