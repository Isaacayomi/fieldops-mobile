import { useMemo } from 'react';
import { useWorkspace } from './SessionProvider';
export function useWorkspaceScope() {
  const member = useWorkspace();
  return useMemo(
    () => ({
      organizationId: member.organizationId,
      technicianId: member.technicianId,
    }),
    [member.organizationId, member.technicianId],
  );
}
