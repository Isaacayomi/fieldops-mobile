import { useCallback, useSyncExternalStore } from 'react';
import { useWorkspace } from '../auth/SessionProvider';
import { technicianService, localCommands } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
export function useJob(id: string) {
  const m = useWorkspace();
  return useResource(
    useCallback(async () => {
      const scope = {
        organizationId: m.organizationId,
        technicianId: m.technicianId,
      };
      const snapshot = await technicianService.getWorkOrder(scope, id);
      if (!snapshot) return null;
      const [site, asset, checklist] = await Promise.all([
        technicianService.getSite(scope, snapshot.workOrder.siteId),
        snapshot.workOrder.assetId
          ? technicianService.getAsset(scope, snapshot.workOrder.assetId)
          : Promise.resolve(null),
        snapshot.workOrder.checklistDefinitionId
          ? technicianService.getChecklist(
              scope,
              snapshot.workOrder.checklistDefinitionId,
            )
          : Promise.resolve(null),
      ]);
      return { ...snapshot, site, asset, checklist };
    }, [id, m.organizationId, m.technicianId]),
  );
}
export function useDraft(id: string) {
  const m = useWorkspace();
  useSyncExternalStore(
    localCommands.subscribe,
    localCommands.getRevision,
    localCommands.getRevision,
  );
  const scope = {
    organizationId: m.organizationId,
    technicianId: m.technicianId,
  };
  return { draft: localCommands.getDraft(scope, id), scope };
}
