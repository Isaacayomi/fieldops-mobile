import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import {
  Section,
  Metadata,
  Notice,
  ActionRow,
  StatePanel,
} from '@/shared/ui/Operational';
import { useSyncStatus } from './useSyncStatus';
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
      <Notice>
        Preview only. No backend, durable outbox, file upload or automatic
        connectivity detection is connected.
      </Notice>
      <Section title="Connection preview">
        <Metadata
          label="Read availability"
          value={
            mode === 'normal'
              ? 'Normal mock reads'
              : mode === 'offline'
                ? 'Offline preview'
                : 'Service failure preview'
          }
        />
        <Text variant="metadata">
          These controls simulate availability; they do not report the phone’s
          network connection.
        </Text>
        {(['normal', 'offline', 'error'] as const).map((value) => (
          <Button
            key={value}
            label={`${value === 'normal' ? 'Normal reads' : value === 'offline' ? 'Preview offline' : 'Preview service failure'}${mode === value ? ' · Selected' : ''}`}
            selected={mode === value}
            variant={mode === value ? 'primary' : 'secondary'}
            onPress={() => setMode(value)}
          />
        ))}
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
      <Section title="Actual session drafts">
        <Text variant="metadata">
          Held in memory only, not queued for upload. App restart or sign-out
          clears these drafts; camera files are temporary.
        </Text>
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
          <StatePanel
            title="No session drafts"
            message="Checklist responses, notes, photos and signatures retained during this session will be listed here."
          />
        )}
      </Section>
      {data && (
        <Section title="Simulated pending operations">
          <Text variant="metadata">
            Sample records below are separate from your drafts. A demo retry
            only removes its sample record; it never changes a work order.
          </Text>
          {!data.operations.length && (
            <StatePanel
              title="No simulated pending operations"
              message="This does not mean your real drafts have synchronized."
            />
          )}
          {data.operations.map((operation) => {
            const job = data.jobs.find(
              (item) => item.id === operation.workOrderId,
            );
            return (
              <Section key={operation.id} title={operation.label}>
                <Metadata
                  label="Demo state"
                  value={
                    operation.status === 'failed'
                      ? 'Failed · simulated'
                      : 'Pending · simulated'
                  }
                />
                {operation.error && (
                  <Text accessibilityRole="alert">{operation.error}</Text>
                )}
                <ActionRow
                  title={job?.reference ?? 'View related work order'}
                  detail={job?.title ?? 'Open assigned job'}
                  onPress={() =>
                    router.push({
                      pathname: '/jobs/[id]',
                      params: { id: operation.workOrderId },
                    })
                  }
                />
                <Button
                  label={
                    operation.status === 'failed'
                      ? 'Simulate retry'
                      : 'Simulate sending'
                  }
                  variant="secondary"
                  disabled={Boolean(busy) || mode !== 'normal'}
                  busy={busy === operation.id}
                  onPress={() => void runPreview(operation.id)}
                />
              </Section>
            );
          })}
          {mode !== 'normal' && (
            <Text variant="metadata">
              Demo operations are paused until Normal reads is selected.
            </Text>
          )}
          <Button
            label="Reset sample queue"
            variant="secondary"
            disabled={Boolean(busy) || mode !== 'normal' || loading}
            onPress={() => void runPreview()}
          />
          {message && <Text accessibilityLiveRegion="polite">{message}</Text>}
        </Section>
      )}
    </Page>
  );
}
