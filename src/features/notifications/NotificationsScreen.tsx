import { useCallback, useState } from 'react';
import { FlatList, View, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { mobileSupportService } from '@/services';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { useWorkspace } from '../auth/SessionProvider';
import { useResource } from '@/shared/hooks/useResource';
import {
  useDemoConnection,
  ConnectionBanner,
} from '@/shared/hooks/DemoConnection';
import { ScreenShell } from '@/shared/layouts/ScreenShell';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { ActionRow, Notice, StatePanel } from '@/shared/ui/Operational';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { NotificationFilter } from './model';
export function NotificationsScreen() {
  const scope = useWorkspaceScope();
  const { timezone } = useWorkspace();
  const { mode } = useDemoConnection();
  const [filter, setFilter] = useState<NotificationFilter | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const { data, loading, error, retry } = useResource(
    useCallback(
      async () => ({
        items: await mobileSupportService.listNotifications(scope),
        preferences: await mobileSupportService.getPreferences(scope),
      }),
      [scope],
    ),
  );
  useFocusEffect(
    useCallback(() => {
      setFilter(null);
      retry();
    }, [retry]),
  );
  const selected = filter ?? data?.preferences.notificationFilter ?? 'all';
  const items = (data?.items ?? []).filter(
    (n) => selected === 'all' || !n.read,
  );
  const toggleRead = async (id: string, read: boolean) => {
    if (busy || mode !== 'normal') return;
    setBusy(id);
    setMessage('');
    try {
      await mobileSupportService.setNotificationRead(scope, id, read);
      retry();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'Unable to update notification.',
      );
    } finally {
      setBusy(null);
    }
  };
  return (
    <ScreenShell tabScreen>
      <FlatList
        style={{ flex: 1 }}
        data={items}
        keyExtractor={(n) => n.id}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={retry}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
            <Text variant="title" accessibilityRole="header">
              Notifications
            </Text>
            <Text variant="metadata">
              Assignments and updates ·{' '}
              {data
                ? `${data.items.filter((n) => !n.read).length} unread`
                : 'Unread count unavailable'}
            </Text>
            <ConnectionBanner />
            <Notice>
              Sample alerts only. Read states last for this session; push
              delivery is not connected.
            </Notice>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
              }}
            >
              {(['all', 'unread'] as const).map((value) => (
                <Button
                  key={value}
                  label={value === 'all' ? 'All notifications' : 'Unread'}
                  selected={selected === value}
                  variant={selected === value ? 'primary' : 'secondary'}
                  onPress={() => setFilter(value)}
                />
              ))}
            </View>
            {loading && <StatePanel title="Loading notifications…" busy />}
            {error && (
              <StatePanel
                title="Notifications unavailable"
                message={error}
                onRetry={retry}
              />
            )}
            {message && <Text accessibilityRole="alert">{message}</Text>}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <StatePanel
              title={
                selected === 'unread'
                  ? 'No unread notifications'
                  : 'No notifications'
              }
              message="Assignment and work-order updates will appear here."
            />
          ) : null
        }
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderRadius: radii.container,
              borderColor: colors.border,
              padding: spacing.lg,
              marginBottom: spacing.md,
              gap: spacing.sm,
            }}
          >
            <Text
              variant="metadata"
              style={{ color: item.read ? colors.inkSecondary : colors.accent }}
            >
              {item.read ? 'Read' : 'Unread'} ·{' '}
              {new Intl.DateTimeFormat('en-GB', {
                timeZone: timezone,
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(item.createdAt))}
            </Text>
            <ActionRow
              title={item.title}
              detail={item.message}
              onPress={() =>
                router.push({
                  pathname: '/jobs/[id]',
                  params: { id: item.workOrderId },
                })
              }
            />
            <Button
              label={item.read ? 'Mark unread' : 'Mark read'}
              variant="secondary"
              busy={busy === item.id}
              disabled={Boolean(busy) || mode !== 'normal'}
              onPress={() => void toggleRead(item.id, !item.read)}
            />
            {mode !== 'normal' && (
              <Text variant="metadata">
                Read-state changes are unavailable in this preview mode.
              </Text>
            )}
          </View>
        )}
      />
    </ScreenShell>
  );
}
