import { useCallback } from 'react';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import {
  Section,
  ActionRow,
  Metadata,
  StatePanel,
} from '@/shared/ui/Operational';
import { technicianService } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useSession, useWorkspace } from './SessionProvider';
import { useWorkspaceScope } from './useWorkspaceScope';
export function ProfileScreen() {
  const { session } = useSession();
  const member = useWorkspace();
  const scope = useWorkspaceScope();
  const { data, loading, error, retry } = useResource(
    useCallback(() => technicianService.getTechnician(scope), [scope]),
  );
  return (
    <Page title="Profile" tabScreen>
      <Text variant="recordTitle">{session?.user.name}</Text>
      <Text>{session?.user.email}</Text>
      <Section title="Technician information">
        {loading && <StatePanel title="Loading technician…" busy />}
        {error && (
          <StatePanel
            title="Technician information unavailable"
            message={error}
            onRetry={retry}
          />
        )}
        {data && (
          <>
            <Metadata label="Name" value={data.name} />
            <Metadata label="Technician ID" value={data.id} />
            <Metadata label="Role" value={member.role} />
          </>
        )}
        {!data && !loading && !error && (
          <StatePanel
            title="Technician record unavailable"
            message="Your signed-in identity remains available above."
          />
        )}
      </Section>
      <Section title="Organization">
        <Metadata label="Workspace" value={member.organizationName} />
        <Metadata label="Organization ID" value={member.organizationId} />
        <Metadata label="Timezone" value={member.timezone} />
        {(session?.memberships.length ?? 0) > 1 && (
          <ActionRow
            title="Switch workspace"
            detail="Choose from your mock memberships"
            onPress={() => router.push('/organizations')}
          />
        )}
      </Section>
      <Section title="Account">
        <ActionRow
          title="Settings"
          detail="Preferences, workspace and sign-out"
          onPress={() => router.push('/settings')}
        />
        <ActionRow
          title="Offline / sync status"
          detail="Session drafts and simulated queue"
          onPress={() => router.push('/sync-status')}
        />
      </Section>
    </Page>
  );
}
