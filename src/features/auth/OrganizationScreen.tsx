import { useState } from 'react';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { ActionRow, Notice, Section } from '@/shared/ui/Operational';
import { useSession } from './SessionProvider';
import { AuthHeader } from './components/AuthHeader';
import { colors } from '@/shared/theme/tokens';
export function OrganizationScreen() {
  const { session, selectOrganization, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const select = async (id: string) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await selectOrganization(id);
      router.replace('/today');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to select workspace.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page
      title="Select workspace"
      subtitle={session?.user.name ?? ''}
      header={<AuthHeader />}
    >
      <Notice>
        Mock memberships · choose an organization to view assigned work.
      </Notice>
      <Section title="Your workspaces">
        {session?.memberships.length === 0 && (
          <Text>
            No workspace memberships. Contact your organization owner.
          </Text>
        )}
        {session?.memberships.map((m) => (
          <ActionRow
            key={m.organizationId}
            title={m.organizationName}
            detail={`${m.role}${session.activeOrganizationId === m.organizationId ? ' · Active' : ''}`}
            disabled={busy}
            selected={session.activeOrganizationId === m.organizationId}
            onPress={() => void select(m.organizationId)}
          />
        ))}
      </Section>
      {busy && <Text accessibilityLiveRegion="polite">Opening workspace…</Text>}
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      <Button
        label="Sign out"
        variant="secondary"
        disabled={busy}
        onPress={() => void signOut()}
      />
    </Page>
  );
}
