import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import {
  Section,
  ActionRow,
  Metadata,
  Notice,
  StatePanel,
} from '@/shared/ui/Operational';
import { useSession, useWorkspace } from '../auth/SessionProvider';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { mobileSupportService } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useDemoConnection } from '@/shared/hooks/DemoConnection';
import type { NotificationFilter } from '../notifications/model';
export function SettingsScreen() {
  const scope = useWorkspaceScope();
  const member = useWorkspace();
  const { session, signOut } = useSession();
  const { mode, setMode } = useDemoConnection();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { data, loading, error, retry } = useResource(
    useCallback(() => mobileSupportService.getPreferences(scope), [scope]),
  );
  const save = async (notificationFilter: NotificationFilter) => {
    if (busy || mode !== 'normal') return;
    setBusy(true);
    setMessage('');
    try {
      await mobileSupportService.savePreferences(scope, { notificationFilter });
      setMessage('Preference retained for this workspace session only.');
      retry();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to save preference.');
    } finally {
      setBusy(false);
    }
  };
  const confirmSignOut = () =>
    Alert.alert(
      'Sign out?',
      'Session drafts, photo references, signatures, notification read states and preferences will be cleared.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: () => {
            setBusy(true);
            void signOut()
              .then(() => setMode('normal'))
              .catch((e: unknown) => {
                setMessage(
                  e instanceof Error ? e.message : 'Unable to sign out.',
                );
                setBusy(false);
              });
          },
        },
      ],
    );
  return (
    <Page title="Settings" back>
      <Section title="Account preferences">
        <Notice>
          Session-only mock preferences. Push delivery, OS notification
          permissions and backend account settings are not connected.
        </Notice>
        <Text variant="control">Default notification view</Text>
        {loading && <StatePanel title="Loading preferences…" busy />}
        {error && (
          <StatePanel
            title="Preferences unavailable"
            message={error}
            onRetry={retry}
          />
        )}
        {data &&
          (['all', 'unread'] as const).map((value) => (
            <Button
              key={value}
              label={`${value === 'all' ? 'All notifications' : 'Unread only'}${data.notificationFilter === value ? ' · Selected' : ''}`}
              selected={data.notificationFilter === value}
              variant={
                data.notificationFilter === value ? 'primary' : 'secondary'
              }
              disabled={busy || mode !== 'normal'}
              onPress={() => void save(value)}
            />
          ))}
        {mode !== 'normal' && (
          <Text variant="metadata">
            Preference changes are unavailable in this preview mode.
          </Text>
        )}
        <Metadata label="Appearance" value="Light · FieldOps chalk" />
        {message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      </Section>
      <Section title="Workspace">
        <Metadata label="Active" value={member.organizationName} />
        {(session?.memberships.length ?? 0) > 1 ? (
          <ActionRow
            title="Switch workspace"
            detail="Available memberships only; no organization administration"
            onPress={() => router.push('/organizations')}
          />
        ) : (
          <Text variant="metadata">
            No other workspace memberships are available.
          </Text>
        )}
        <ActionRow
          title="Offline / sync status"
          detail="Inspect drafts and preview connection states"
          onPress={() => router.push('/sync-status')}
        />
      </Section>
      <Section title="Session">
        <Text variant="metadata">
          Mock authentication. Sign-in is required again after an app restart.
        </Text>
        <Button
          label="Sign out"
          variant="secondary"
          disabled={busy}
          onPress={confirmSignOut}
        />
      </Section>
    </Page>
  );
}
