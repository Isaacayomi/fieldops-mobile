import { View, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import {
  Section,
  Metadata,
  ActionRow,
  StatePanel,
} from '@/shared/ui/Operational';
import { useSyncStatus } from './useSyncStatus';
import { colors, radii, spacing } from '@/shared/theme/tokens';

export function SyncStatusScreen() {
  const {
    data,
    loading,
    error,
    retry,
    drafts,
    busy,
    message,
    runPreview,
    mode,
    setMode,
  } = useSyncStatus();

  return (
    <Page title="Offline / sync status" back>
      {/* Read availability connection preview */}
      <Section title="CONNECTION PREVIEW">
        <View style={styles.previewBlock}>
          <Text variant="control" style={{ color: colors.ink }}>
            Read availability mode
          </Text>
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            Simulate offline and failure states to preview mobile resilience.
          </Text>

          <View style={styles.segmentedRow}>
            {(
              [
                ['normal', 'Normal reads'],
                ['offline', 'Offline preview'],
                ['error', 'Failure preview'],
              ] as const
            ).map(([value, label]) => {
              const isSelected = mode === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setMode(value)}
                  style={({ pressed }) => [
                    styles.segmentButton,
                    isSelected && styles.segmentButtonActive,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text
                    variant="label"
                    style={[
                      styles.segmentButtonText,
                      isSelected && styles.segmentButtonTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {label.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Metadata
          label="Current mode"
          value={
            mode === 'normal'
              ? 'Normal reads'
              : mode === 'offline'
                ? 'Offline preview'
                : 'Service failure preview'
          }
        />
      </Section>

      {loading && <StatePanel title="Loading draft and queue context…" busy />}
      {error && (
        <StatePanel
          title={
            data
              ? 'Showing available session context'
              : 'Sync context unavailable'
          }
          message={error}
          onRetry={retry}
        />
      )}

      {/* Actual session drafts */}
      <Section title={`SESSION DRAFTS (${drafts.length})`}>
        {drafts.length ? (
          drafts.map(({ workOrderId, job, summary }) => (
            <ActionRow
              key={workOrderId}
              title={job ? `${job.reference} · ${job.title}` : workOrderId}
              detail={summary}
              onPress={() =>
                router.push({
                  pathname: '/jobs/[id]',
                  params: { id: workOrderId },
                })
              }
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text variant="body" style={{ color: colors.inkSecondary }}>
              No session drafts retained. Checklist responses, notes, photos,
              and signatures captured during this session will be listed here.
            </Text>
          </View>
        )}
      </Section>

      {/* Simulated pending operations */}
      {data && (
        <Section
          title={`SIMULATED OPERATIONS QUEUE (${data.operations.length})`}
        >
          {!data.operations.length ? (
            <View style={styles.emptyContainer}>
              <Text variant="body" style={{ color: colors.inkSecondary }}>
                No simulated pending operations in queue.
              </Text>
            </View>
          ) : (
            <View style={styles.queueContainer}>
              {data.operations.map((operation) => {
                const job = data.jobs.find(
                  (item) => item.id === operation.workOrderId,
                );
                const isFailed = operation.status === 'failed';
                return (
                  <View key={operation.id} style={styles.operationCard}>
                    <View style={styles.opHeader}>
                      <Text variant="recordTitle" style={{ color: colors.ink }}>
                        {operation.label}
                      </Text>
                      <View
                        style={[
                          styles.opBadge,
                          {
                            backgroundColor: isFailed
                              ? colors.dangerBackground
                              : colors.warningBackground,
                            borderColor: isFailed
                              ? colors.danger
                              : colors.warning,
                          },
                        ]}
                      >
                        <Text
                          variant="label"
                          style={{
                            color: isFailed ? colors.danger : colors.warning,
                            fontWeight: '600',
                          }}
                        >
                          {isFailed
                            ? 'FAILED · SIMULATED'
                            : 'PENDING · SIMULATED'}
                        </Text>
                      </View>
                    </View>

                    {operation.error ? (
                      <Text
                        accessibilityRole="alert"
                        variant="metadata"
                        style={{ color: colors.danger }}
                      >
                        {operation.error}
                      </Text>
                    ) : null}

                    <ActionRow
                      title={job?.reference ?? 'Related work order'}
                      detail={job?.title ?? 'Open assigned job'}
                      onPress={() =>
                        router.push({
                          pathname: '/jobs/[id]',
                          params: { id: operation.workOrderId },
                        })
                      }
                    />

                    <Button
                      label={isFailed ? 'Simulate retry' : 'Simulate sending'}
                      variant="secondary"
                      disabled={Boolean(busy) || mode !== 'normal'}
                      busy={busy === operation.id}
                      onPress={() => void runPreview(operation.id)}
                    />
                  </View>
                );
              })}
            </View>
          )}

          {mode !== 'normal' && (
            <View style={styles.noticeBlock}>
              <Text variant="metadata" style={{ color: colors.inkMuted }}>
                Demo operations are paused until Normal reads is selected.
              </Text>
            </View>
          )}

          <View style={styles.queueActions}>
            <Button
              label="Reset sample queue"
              variant="secondary"
              disabled={Boolean(busy) || mode !== 'normal' || loading}
              onPress={() => void runPreview()}
            />
          </View>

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
        </Section>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  previewBlock: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  segmentButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  segmentButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  segmentButtonText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '600',
  },
  segmentButtonTextActive: {
    color: '#FFFFFF',
  },
  emptyContainer: {
    padding: spacing.lg,
  },
  queueContainer: {
    gap: spacing.md,
    padding: spacing.md,
  },
  operationCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control,
    padding: spacing.md,
    gap: spacing.sm,
  },
  opHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  opBadge: {
    borderWidth: 1,
    borderRadius: radii.label,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
  noticeBlock: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  queueActions: {
    padding: spacing.lg,
    paddingTop: spacing.xs,
  },
  messageBox: {
    padding: spacing.lg,
    paddingTop: 0,
  },
});
