import { useCallback, useState } from 'react';
import { FlatList, View, RefreshControl, StyleSheet, Pressable } from 'react-native';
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
import { StatePanel } from '@/shared/ui/Operational';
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
        contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.xxl }}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={retry}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text variant="title" accessibilityRole="header">
                Notifications
              </Text>
              {data && (
                <View style={styles.unreadBadge}>
                  <Text variant="label" style={styles.unreadBadgeText}>
                    {data.items.filter((n) => !n.read).length} UNREAD
                  </Text>
                </View>
              )}
            </View>

            <ConnectionBanner />

            {/* Filter buttons */}
            <View style={styles.filterRow}>
              {(['all', 'unread'] as const).map((value) => {
                const isSelected = selected === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setFilter(value)}
                    style={[
                      styles.filterTab,
                      isSelected && styles.filterTabActive,
                    ]}
                  >
                    <Text
                      variant="label"
                      style={[
                        styles.filterTabText,
                        isSelected && styles.filterTabTextActive,
                      ]}
                    >
                      {value === 'all' ? 'ALL NOTIFICATIONS' : 'UNREAD ONLY'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {loading && <StatePanel title="Loading notifications…" busy />}
            {error && (
              <StatePanel
                title="Notifications unavailable"
                message={error}
                onRetry={retry}
              />
            )}
            {message ? (
              <Text
                accessibilityRole="alert"
                variant="metadata"
                style={{ color: colors.danger }}
              >
                {message}
              </Text>
            ) : null}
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
        renderItem={({ item }) => {
          const isUnread = !item.read;
          return (
            <View
              style={[
                styles.itemRow,
                isUnread && styles.itemRowUnread,
              ]}
            >
              {/* Left indicator bar */}
              <View
                style={[
                  styles.statusBar,
                  {
                    backgroundColor: isUnread ? colors.accent : 'transparent',
                  },
                ]}
              />

              <View style={styles.itemContent}>
                {/* Meta header row */}
                <View style={styles.itemMetaRow}>
                  <Text
                    variant="label"
                    style={{
                      color: isUnread ? colors.accent : colors.inkMuted,
                      fontWeight: isUnread ? '600' : '400',
                    }}
                  >
                    {isUnread ? 'NEW' : 'READ'} ·{' '}
                    {new Intl.DateTimeFormat('en-GB', {
                      timeZone: timezone,
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(item.createdAt))}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.read ? 'Mark unread' : 'Mark read'}
                    disabled={Boolean(busy) || mode !== 'normal'}
                    onPress={() => void toggleRead(item.id, !item.read)}
                    style={({ pressed }) => [
                      styles.toggleReadBtn,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text variant="label" style={styles.toggleReadText}>
                      {busy === item.id
                        ? 'SAVING…'
                        : item.read
                          ? 'MARK UNREAD'
                          : 'MARK READ'}
                    </Text>
                  </Pressable>
                </View>

                {/* Notification title and message */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open related work order for ${item.title}`}
                  onPress={() =>
                    router.push({
                      pathname: '/jobs/[id]',
                      params: { id: item.workOrderId },
                    })
                  }
                  style={({ pressed }) => [
                    styles.messagePressable,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text
                    variant="recordTitle"
                    style={{
                      color: colors.ink,
                      fontWeight: isUnread ? '600' : '500',
                    }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    variant="metadata"
                    style={{ color: colors.inkSecondary, marginTop: 2 }}
                  >
                    {item.message}
                  </Text>
                  <Text
                    variant="label"
                    style={styles.openJobLink}
                  >
                    VIEW WORK ORDER →
                  </Text>
                </Pressable>

                {mode !== 'normal' && (
                  <Text variant="label" style={{ color: colors.inkMuted }}>
                    Read-state changes are paused in this preview mode.
                  </Text>
                )}
              </View>
            </View>
          );
        }}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadBadge: {
    backgroundColor: colors.accentSubtle,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radii.label,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  unreadBadgeText: {
    color: colors.accent,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterTabActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterTabText: {
    color: colors.inkSecondary,
    letterSpacing: 0.5,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  itemRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    overflow: 'hidden',
  },
  itemRowUnread: {
    backgroundColor: '#FFFCFA',
  },
  statusBar: {
    width: 3,
    alignSelf: 'stretch',
    flexShrink: 0,
  },
  itemContent: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingLeft: spacing.md,
    gap: spacing.xs,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  toggleReadBtn: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: 3,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleReadText: {
    color: colors.inkSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  messagePressable: {
    gap: 2,
    paddingVertical: spacing.xs,
  },
  openJobLink: {
    color: colors.accent,
    fontWeight: '600',
    marginTop: spacing.xs,
    letterSpacing: 0.5,
  },
});
