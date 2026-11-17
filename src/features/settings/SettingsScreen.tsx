import { useCallback, useState } from 'react';
import { Alert, View, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import {
  Section,
  ActionRow,
  Metadata,
  StatePanel,
} from '@/shared/ui/Operational';
import { useSession, useWorkspace } from '../auth/SessionProvider';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { mobileSupportService, localCommands } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useDemoConnection } from '@/shared/hooks/DemoConnection';
import type { NotificationFilter } from '../notifications/model';
import { colors, radii, spacing } from '@/shared/theme/tokens';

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

  const confirmSignOut = () => {
    const unsubmittedDrafts = localCommands.listDrafts(scope);
    const unsubmittedCount = unsubmittedDrafts.length;
    const alertMessage =
      unsubmittedCount > 0
        ? `You have ${unsubmittedCount} unsubmitted work order draft(s). Drafts will remain safely preserved on this device under your account, but have not yet been synchronized with the dispatch office. Are you sure you want to sign out?`
        : 'Session view states and notification read indicators will be reset. Are you sure you want to sign out?';

    Alert.alert('Sign out?', alertMessage, [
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
    ]);
  };

  return (
    <Page title="Settings" back>
      <Section title="ACCOUNT PREFERENCES">
        <View style={styles.prefBlock}>
          <Text variant="control" style={{ color: colors.ink }}>
            Default notification view
          </Text>
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            Choose which notifications are displayed when opening the
            notifications tab.
          </Text>

          {loading && <StatePanel title="Loading preferences…" busy />}
          {error && (
            <StatePanel
              title="Preferences unavailable"
              message={error}
              onRetry={retry}
            />
          )}

          {data && (
            <View style={styles.segmentedRow}>
              {(['all', 'unread'] as const).map((value) => {
                const isSelected = data.notificationFilter === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    disabled={busy || mode !== 'normal'}
                    onPress={() => void save(value)}
                    style={({ pressed }) => [
                      styles.segmentButton,
                      isSelected && styles.segmentButtonActive,
                      pressed && { opacity: 0.8 },
                      (busy || mode !== 'normal') && { opacity: 0.6 },
                    ]}
                  >
                    <Text
                      variant="control"
                      style={[
                        styles.segmentButtonText,
                        isSelected && styles.segmentButtonTextActive,
                      ]}
                    >
                      {value === 'all' ? 'All notifications' : 'Unread only'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {mode !== 'normal' && (
            <Text variant="metadata" style={{ color: colors.inkMuted }}>
              Preference changes are unavailable in this preview mode.
            </Text>
          )}

          {message ? (
            <Text
              variant="metadata"
              style={{ color: colors.inkSecondary }}
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          ) : null}
        </View>

        <Metadata label="Appearance" value="Light · FieldOps chalk" />
      </Section>

      <Section title="ACTIVE WORKSPACE">
        <Metadata label="Workspace" value={member.organizationName} />
        <Metadata label="Role" value={member.role.toUpperCase()} />
        <Metadata label="Timezone" value={member.timezone} />
        {(session?.memberships.length ?? 0) > 1 && (
          <ActionRow
            title="Switch workspace"
            detail="Change the current active organization"
            onPress={() => router.push('/organizations')}
          />
        )}
        <ActionRow
          title="Offline / sync status"
          detail="Preview connection modes & session drafts"
          onPress={() => router.push('/sync-status')}
        />
      </Section>

      <Section title="SESSION MANAGEMENT">
        <View style={styles.sessionBlock}>
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            Signing out will clear local session drafts, cached photos, and
            authentication state on this device.
          </Text>
          <Button
            label="Sign out"
            variant="danger"
            disabled={busy}
            onPress={confirmSignOut}
          />
        </View>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  prefBlock: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  segmentButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  segmentButtonText: {
    color: colors.ink,
  },
  segmentButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  sessionBlock: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});
