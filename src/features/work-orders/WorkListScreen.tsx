import { ConnectionBanner } from '@/shared/hooks/DemoConnection';
import { useCallback, useState } from 'react';
import { FlatList, View, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { ScreenShell } from '@/shared/layouts/ScreenShell';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { colors, radii } from '@/shared/theme/tokens';
import { ActionRow, StatePanel } from '@/shared/ui/Operational';
import { technicianService } from '@/services';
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
          asset: await technicianService.getAsset(scope, s.workOrder.assetId),
        })),
      );
    }, [m.organizationId, m.technicianId]),
  );
  const records = (data ?? [])
    .filter(
      (s) =>
        (!filter || s.workOrder.status === filter) &&
        (!today || agendaGroup(s.workOrder, fixtureClock, m.timezone) !== null),
    )
    .sort((a, b) =>
      (a.workOrder.dueAt ?? '9999').localeCompare(b.workOrder.dueAt ?? '9999'),
    );
  const statuses = [...new Set((data ?? []).map((s) => s.workOrder.status))];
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
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        ListHeaderComponent={
          <View style={{ gap: 12, paddingBottom: 16 }}>
            <View
              style={{
                backgroundColor: colors.tint,
                borderRadius: radii.container,
                paddingHorizontal: 12,
              }}
            >
              <ActionRow
                title={m.organizationName}
                detail={`${session?.user.name} · Switch workspace`}
                onPress={() => router.push('/organizations')}
              />
            </View>
            <Text variant="title" accessibilityRole="header">
              {today ? 'Today' : 'Work orders'}
            </Text>
            <Text variant="metadata" style={{ color: colors.inkSecondary }}>
              {today
                ? new Intl.DateTimeFormat('en-GB', {
                    timeZone: m.timezone,
                    weekday: 'short',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(new Date(fixtureClock))
                : 'Assigned to you'}
            </Text>
            <ConnectionBanner />
            <Text variant="metadata" style={{ color: colors.inkSecondary }}>
              Demo workspace · sample date 11 Oct 2026 · no server sync
            </Text>
            {!today && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Button
                  label="All"
                  variant="filter"
                  selected={filter === null}
                  onPress={() => setFilter(null)}
                />
                {statuses.map((status) => (
                  <Button
                    key={status}
                    label={status}
                    variant="filter"
                    selected={filter === status}
                    onPress={() => setFilter(status)}
                  />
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
                  fixtureClock,
                  m.timezone,
                ) !==
                  agendaGroup(item.workOrder, fixtureClock, m.timezone)) && (
                <Text
                  variant="section"
                  accessibilityRole="header"
                  style={{ marginTop: 24, marginBottom: 4 }}
                >
                  {agendaGroup(item.workOrder, fixtureClock, m.timezone)}
                  {' · '}
                  {
                    records.filter(
                      (record) =>
                        agendaGroup(
                          record.workOrder,
                          fixtureClock,
                          m.timezone,
                        ) ===
                        agendaGroup(item.workOrder, fixtureClock, m.timezone),
                    ).length
                  }
                </Text>
              )}
            <JobRow
              job={item.workOrder}
              site={item.site?.name ?? 'Site unavailable'}
              asset={item.asset?.reference ?? 'Asset unavailable'}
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
