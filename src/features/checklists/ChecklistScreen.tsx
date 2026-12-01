import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { StatePanel, Section } from '@/shared/ui/Operational';
import { useToast } from '@/shared/ui/ToastProvider';
import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
import { useJob, useDraft } from '../work-orders/hooks';
import { localCommands, technicianService } from '@/services';
import { validateResponse } from './validation';
import { ChecklistInput } from './ChecklistInput';
import { colors, radii, spacing } from '@/shared/theme/tokens';

export function ChecklistScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const toast = useToast();
  const [responses, setResponses] = useState(draft.responses);
  const [raw, setRaw] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.values(draft.responses)
        .filter((r) => r.type === 'numeric')
        .map((r) => [
          r.itemId,
          r.type === 'numeric' && r.value !== null ? String(r.value) : '',
        ]),
    ),
  );
  const [dirty, setDirty] = useState(false);
  const [review, setReview] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [savedModal, setSavedModal] = useState<{
    synced: boolean;
    answered: number;
    total: number;
  } | null>(null);
  useDiscardGuard(dirty);

  if (!data)
    return (
      <Page title="Checklist" back>
        <StatePanel
          title={loading ? 'Loading checklist…' : 'Checklist unavailable'}
          message={error}
          busy={loading}
          onRetry={retry}
        />
      </Page>
    );

  const items = data.checklist?.items ?? [];
  const errors = items.map((i) => validateResponse(i, responses[i.id]));
  const answered = items.filter((i) => {
    const r = responses[i.id];
    return r?.type === 'text' ? r.value.trim() !== '' : r && r.value !== null;
  }).length;
  const progressPercent =
    items.length > 0 ? Math.round((answered / items.length) * 100) : 0;

  const save = async () => {
    setReview(true);
    if (
      Object.values(responses).some(
        (r) =>
          r.type === 'numeric' && r.value !== null && !Number.isFinite(r.value),
      )
    ) {
      const msg = 'Resolve highlighted responses before saving this draft.';
      setMessage(msg);
      toast.error(msg);
      return;
    }
    setBusy(true);
    try {
      await localCommands.saveResponses(scope, id, responses);
      let synced = false;
      try {
        await technicianService.submitChecklist(scope, id, responses);
        synced = true;
        setMessage(
          'Checklist draft saved to session and synchronized with service.',
        );
        toast.success('Checklist saved & synced');
      } catch {
        setMessage('Checklist draft saved locally on device.');
        toast.info('Checklist saved locally (offline)');
      }
      setDirty(false);
      setSavedModal({ synced, answered, total: items.length });
    } catch (e) {
      setMessage(String(e));
      toast.error('Failed to save checklist');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title={data.workOrder.reference}
      subtitle={data.checklist?.title ?? 'Checklist'}
      back
      footer={
        <Button
          label="Save session draft"
          busy={busy}
          onPress={() => void save()}
        />
      }
    >
      {/* Progress Block */}
      <View style={styles.progressContainer}>
        <View style={styles.progressHeader}>
          <Text variant="label" style={styles.progressLabel}>
            COMPLETION PROGRESS
          </Text>
          <Text variant="metadata" style={styles.progressCount}>
            {answered} of {items.length} answered ({progressPercent}%)
          </Text>
        </View>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${progressPercent}%`,
                backgroundColor:
                  progressPercent === 100 ? colors.success : colors.accent,
              },
            ]}
          />
        </View>
      </View>

      {!items.length && <StatePanel title="No checklist attached" />}

      {items.map((item, index) => (
        <Section key={item.id} title={`ITEM ${index + 1} OF ${items.length}`}>
          <ChecklistInput
            item={item}
            response={responses[item.id]}
            raw={raw[item.id] ?? ''}
            error={review ? (errors[index] ?? null) : null}
            onChange={(response, value) => {
              setResponses((prev) => ({ ...prev, [item.id]: response }));
              if (value !== undefined)
                setRaw((prev) => ({ ...prev, [item.id]: value }));
              setDirty(true);
              setMessage('');
            }}
          />
        </Section>
      ))}

      {message ? (
        <View style={styles.messageBox}>
          <Text
            variant="metadata"
            style={{ color: colors.inkSecondary }}
            accessibilityLiveRegion="polite"
          >
            {message}
          </Text>
        </View>
      ) : null}

      <Modal
        visible={Boolean(savedModal)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSavedModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSavedModal(null)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss checklist saved dialog"
          />
          <View style={styles.modalCard}>
            <View style={styles.modalBadge}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 6 9 17l-5-5"
                  stroke="#047857"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
            <Text variant="recordTitle" style={styles.modalTitle}>
              Session Checklist Saved
            </Text>
            <Text variant="metadata" style={styles.modalBody}>
              {savedModal
                ? `${savedModal.answered} of ${savedModal.total} items saved${savedModal.synced ? ' and synchronized with dispatch.' : ' locally on your device.'}`
                : ''}
            </Text>
            <View style={styles.modalActions}>
              <Button
                label="Back to Work Order"
                onPress={() => {
                  setSavedModal(null);
                  router.back();
                }}
              />
              <Button
                label="Keep Editing"
                variant="secondary"
                onPress={() => setSavedModal(null)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  progressContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.container,
    padding: spacing.md,
    gap: spacing.xs + 2,
    marginBottom: spacing.xs,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: colors.inkMuted,
    letterSpacing: 0.8,
  },
  progressCount: {
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  progressBarBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  messageBox: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control,
    marginTop: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 16,
  },
  modalBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  modalTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalBody: {
    color: colors.inkSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  modalActions: {
    width: '100%',
    gap: spacing.sm,
  },
});
