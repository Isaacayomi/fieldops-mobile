import { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import {
  Section,
  Metadata,
  ActionRow,
  StatePanel,
} from '@/shared/ui/Operational';
import { mobileSupportService } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useWorkspace } from '../auth/SessionProvider';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { AssociatedWorkOrders } from './AssociatedWorkOrders';
import { colors, spacing } from '@/shared/theme/tokens';

export function AssetDetailsScreen({ id }: { id: string }) {
  const scope = useWorkspaceScope();
  const { timezone } = useWorkspace();
  const { data, loading, error, retry } = useResource(
    useCallback(
      () => mobileSupportService.getAssetContext(scope, id),
      [scope, id],
    ),
  );

  return (
    <Page
      title="Asset details"
      subtitle={data ? `${data.asset.reference} · ${data.asset.name}` : ''}
      back
    >
      {loading && <StatePanel title="Loading asset…" busy />}
      {error && (
        <StatePanel
          title="Asset details unavailable"
          message={error}
          onRetry={retry}
        />
      )}
      {!data && !loading && !error && (
        <StatePanel
          title="Asset unavailable"
          message="This asset could not be found in the active workspace."
          onRetry={retry}
        />
      )}

      {data && (
        <>
          <Section title="IDENTIFICATION">
            <Metadata label="Equipment" value={data.asset.name} />
            <Metadata label="Asset tag" value={data.asset.reference} />
            {data.identification ? (
              <>
                <Metadata
                  label="Manufacturer"
                  value={data.identification.manufacturer}
                />
                <Metadata label="Model" value={data.identification.model} />
                <Metadata
                  label="Serial number"
                  value={data.identification.serialNumber}
                />
              </>
            ) : (
              <View style={styles.paddedBlock}>
                <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                  No further identification supplied.
                </Text>
              </View>
            )}
          </Section>

          <Section title="LOCATION">
            {data.site ? (
              <ActionRow
                title={data.site.name}
                detail={data.site.address}
                onPress={() =>
                  router.push({
                    pathname: '/sites/[id]',
                    params: { id: data.site!.id },
                  })
                }
              />
            ) : (
              <View style={styles.paddedBlock}>
                <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                  Site information unavailable.
                </Text>
              </View>
            )}
          </Section>

          <Section title={`SERVICE HISTORY (${data.serviceHistory.length})`}>
            {data.serviceHistory.length ? (
              data.serviceHistory.map((record) => (
                <View key={record.id} style={styles.historyRow}>
                  <Text variant="label" style={styles.historyDate}>
                    {new Intl.DateTimeFormat('en-GB', {
                      timeZone: timezone,
                      dateStyle: 'medium',
                    })
                      .format(new Date(record.servicedAt))
                      .toUpperCase()}
                  </Text>
                  <Text variant="body" style={styles.historySummary}>
                    {record.summary}
                  </Text>
                </View>
              ))
            ) : (
              <View style={styles.paddedBlock}>
                <StatePanel
                  title="No service records available"
                  message="No sample history has been supplied for this asset and technician."
                />
              </View>
            )}
          </Section>

          <AssociatedWorkOrders
            jobs={data.workOrders}
            site={data.site?.name ?? 'Site unavailable'}
            assets={[data.asset]}
          />
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  paddedBlock: {
    padding: spacing.lg,
  },
  historyRow: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  historyDate: {
    color: colors.inkMuted,
    letterSpacing: 0.6,
  },
  historySummary: {
    color: colors.ink,
  },
});
