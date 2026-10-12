import { useCallback, useState, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  localCommands,
  mobileSupportService,
  technicianService,
} from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useDemoConnection } from '@/shared/hooks/DemoConnection';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { describeDraft } from './draftSummary';
export function useSyncStatus() {
  const scope = useWorkspaceScope();
  const { mode, setMode } = useDemoConnection();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  useSyncExternalStore(
    localCommands.subscribe,
    localCommands.getRevision,
    localCommands.getRevision,
  );
  const { data, loading, error, retry } = useResource(
    useCallback(async () => {
      const jobs = [];
      let cursor: string | undefined;
      do {
        const page = await technicianService.listAssignedWorkOrders(
          scope,
          cursor,
        );
        jobs.push(...page.items.map((item) => item.workOrder));
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return {
        jobs,
        operations: await mobileSupportService.listSyncPreview(scope),
      };
    }, [scope]),
  );
  useFocusEffect(
    useCallback(() => {
      retry();
    }, [retry]),
  );
  const drafts = localCommands
    .listDrafts(scope)
    .map(({ workOrderId, draft }) => ({
      workOrderId,
      job: data?.jobs.find((job) => job.id === workOrderId),
      summary: describeDraft(draft),
    }))
    .filter((item) => item.summary);
  const runPreview = async (id?: string) => {
    if (busy || mode !== 'normal') return;
    setBusy(id ?? 'reset');
    setMessage('');
    try {
      if (id) await mobileSupportService.simulateSync(scope, id);
      else await mobileSupportService.resetSyncPreview(scope);
      setMessage(
        id
          ? 'Demo operation completed in memory. No draft, photo or lifecycle change was uploaded.'
          : 'Sample queue restored. Actual session drafts are unchanged.',
      );
      retry();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to run preview.');
    } finally {
      setBusy(null);
    }
  };
  return {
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
  };
}
