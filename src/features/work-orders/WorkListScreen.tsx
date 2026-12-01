import { useCallback, useState } from 'react';
import {
  FlatList,
  View,
  RefreshControl,
  StyleSheet,
  Pressable,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ScreenShell } from '@/shared/layouts/ScreenShell';
import { Text } from '@/shared/ui/Text';
import { colors, spacing } from '@/shared/theme/tokens';
import { StatePanel } from '@/shared/ui/Operational';
import { ConnectionBanner } from '@/shared/hooks/DemoConnection';
import { isLiveApi, technicianService } from '@/services';
import { fixtureClock } from '@/services/mock/fixtures';
import { useResource } from '@/shared/hooks/useResource';
import { useWorkspace, useSession } from '../auth/SessionProvider';
import { JobRow } from './components/JobRow';
import { agendaGroup, dueLabel } from './agenda';
import type { LifecycleStatus } from './model';

export function WorkListScreen({ today = false }: { today?: boolean }) {
  const m = useWorkspace();
  const { session } = useSession();
  const [filter, setFilter] = useState<LifecycleStatus | null>(null);
  const { data, loading, error, retry } = useResource(
    useCallback(async () => {
      const scope = {
        organizationId: m.organizationId,
        technicianId: m.technicianId,
      };
      const items = [];
      let cursor: string | undefined;
      do {
        const page = await technicianService.listAssignedWorkOrders(
          scope,
          cursor,
        );
        items.push(...page.items);
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return Promise.all(
        items.map(async (s) => ({
          ...s,
          site: await technicianService.getSite(scope, s.workOrder.siteId),
          asset: s.workOrder.assetId
            ? await technicianService.getAsset(scope, s.workOrder.assetId)
            : null,
        })),
      );
    }, [m.organizationId, m.technicianId]),
  );

  const clockNow = isLiveApi ? new Date().toISOString() : fixtureClock;

  useFocusEffect(
    useCallback(() => {
      retry();
    }, [retry]),
  );

  const records = (data ?? [])
    .filter(
      (s) =>
        s.workOrder.status !== 'Draft' &&
        (!filter || s.workOrder.status === filter) &&
        (!today || agendaGroup(s.workOrder, clockNow, m.timezone) !== null),
    )
    .sort((a, b) =>
      (a.workOrder.dueAt ?? '9999').localeCompare(b.workOrder.dueAt ?? '9999'),
    );

  const statuses = [
    ...new Set(
      (data ?? [])
        .map((s) => s.workOrder.status)
        .filter((st) => st !== 'Draft'),
    ),
  ];

  return (
    <ScreenShell tabScreen>
      <FlatList
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        keyboardShouldPersistTaps="handled"
        data={records}
        keyExtractor={(s) => s.workOrder.id}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={retry}
            tintColor={colors.accent}
          />
        }
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 104 }}
        ListHeaderComponent={
          <View style={styles.header}>
            {/* Compact workspace context */}
            <View style={styles.workspaceRow}>
              <View style={styles.orgMonogram}>
                <Text variant="label" style={{ color: colors.accent }}>
                  {m.organizationName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </Text>
              </View>
              <Text variant="metadata" style={styles.orgName} numberOfLines={1}>
                {m.organizationName}
              </Text>
              <Text variant="label" style={styles.userName}>
                {session?.user.name}
              </Text>
            </View>

            {/* Screen title */}
            <Text
              variant="title"
              accessibilityRole="header"
              style={styles.screenTitle}
            >
              {today ? 'Today' : 'Work orders'}
            </Text>

            {today && (
              <Text variant="metadata" style={styles.dateLabel}>
                {new Intl.DateTimeFormat('en-GB', {
                  timeZone: m.timezone,
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }).format(new Date(clockNow))}
              </Text>
            )}

            <ConnectionBanner />

            {/* Filter tabs (Work Orders only) */}
            {!today && statuses.length > 0 && (
              <View style={styles.filterRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === null }}
                  onPress={() => setFilter(null)}
                  style={[
                    styles.filterTab,
                    filter === null && styles.filterTabActive,
                  ]}
                >
                  <Text
                    variant="label"
                    style={[
                      styles.filterTabText,
                      filter === null && styles.filterTabTextActive,
                    ]}
                  >
                    ALL
                  </Text>
                </Pressable>
                {statuses.map((status) => (
                  <Pressable
                    key={status}
                    accessibilityRole="button"
                    accessibilityState={{ selected: filter === status }}
                    onPress={() => setFilter(status)}
                    style={[
                      styles.filterTab,
                      filter === status && styles.filterTabActive,
                    ]}
                  >
                    <Text
                      variant="label"
                      style={[
                        styles.filterTabText,
                        filter === status && styles.filterTabTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {status.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {loading && <StatePanel title="Loading assigned work…" busy />}
            {error && (
              <StatePanel
                title="Unable to load work"
                message={error}
                onRetry={retry}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <StatePanel
              title={
                filter
                  ? 'No matching work orders'
                  : today
                    ? 'No work due today'
                    : 'No assigned work orders'
              }
              message="Try another workspace or refresh your assigned work."
              onRetry={retry}
            />
          ) : null
        }
        renderItem={({ item, index }) => (
          <View>
            {today &&
              (index === 0 ||
                agendaGroup(
                  records[index - 1]!.workOrder,
                  clockNow,
                  m.timezone,
                ) !==
                  agendaGroup(item.workOrder, clockNow, m.timezone)) && (
                <View style={styles.groupHeader}>
                  <Text
                    variant="section"
                    accessibilityRole="header"
                    style={styles.groupLabel}
                  >
                    {agendaGroup(
                      item.workOrder,
                      clockNow,
                      m.timezone,
                    )?.toUpperCase()}
                  </Text>
                  <View style={styles.groupCount}>
                    <Text variant="label" style={styles.groupCountText}>
                      {
                        records.filter(
                          (record) =>
                            agendaGroup(
                              record.workOrder,
                              clockNow,
                              m.timezone,
                            ) ===
                            agendaGroup(
                              item.workOrder,
                              clockNow,
                              m.timezone,
                            ),
                        ).length
                      }
                    </Text>
                  </View>
                </View>
              )}
            <JobRow
              job={item.workOrder}
              site={item.site?.name ?? 'Site unavailable'}
              asset={
                item.asset?.reference ??
                (item.workOrder.assetId
                  ? 'Asset unavailable'
                  : 'General site service')
              }
              due={dueLabel(item.workOrder.dueAt, m.timezone)}
              onPress={() =>
                router.push({
                  pathname: '/jobs/[id]',
                  params: { id: item.workOrder.id },
                })
              }
            />
          </View>
        )}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  workspaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  orgMonogram: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: colors.accentSubtle,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  orgName: {
    flex: 1,
    color: colors.ink,
  },
  userName: {
    color: colors.inkMuted,
    flexShrink: 0,
  },
  screenTitle: {
    marginTop: spacing.xs,
  },
  dateLabel: {
    color: colors.inkSecondary,
    marginTop: -spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  groupLabel: {
    color: colors.inkMuted,
    letterSpacing: 0.8,
  },
  groupCount: {
    minWidth: 20,
    height: 18,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  groupCountText: {
    color: colors.inkSecondary,
  },
});
