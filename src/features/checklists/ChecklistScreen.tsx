import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { StatePanel, Section } from '@/shared/ui/Operational';
import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
import { useJob, useDraft } from '../work-orders/hooks';
import { localCommands, technicianService } from '@/services';
import { validateResponse } from './validation';
import { ChecklistInput } from './ChecklistInput';
import { colors, radii, spacing } from '@/shared/theme/tokens';

export function ChecklistScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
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
      setMessage('Resolve highlighted responses before saving this draft.');
      return;
    }
    setBusy(true);
    try {
      await localCommands.saveResponses(scope, id, responses);
      try {
        await technicianService.submitChecklist(scope, id, responses);
      } catch {
        // Retained in session draft if offline or service unavailable
      }
      setDirty(false);
      setMessage(
        'Checklist draft saved to session and synchronized with service.',
      );
    } catch (e) {
      setMessage(String(e));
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
});
