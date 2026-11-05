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
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { AssociatedWorkOrders } from './AssociatedWorkOrders';
import { colors, spacing } from '@/shared/theme/tokens';

export function SiteDetailsScreen({ id }: { id: string }) {
  const scope = useWorkspaceScope();
  const { data, loading, error, retry } = useResource(
    useCallback(
      () => mobileSupportService.getSiteContext(scope, id),
      [scope, id],
    ),
  );

  return (
    <Page title="Site details" subtitle={data?.site.name ?? ''} back>
      {loading && <StatePanel title="Loading site…" busy />}
      {error && (
        <StatePanel
          title="Site details unavailable"
          message={error}
          onRetry={retry}
        />
      )}
      {!data && !loading && !error && (
        <StatePanel
          title="Site unavailable"
          message="This site could not be found in the active workspace."
          onRetry={retry}
        />
      )}

      {data && (
        <>
          <Section title="LOCATION & CUSTOMER">
            <Metadata label="Site name" value={data.site.name} />
            <Metadata
              label="Customer"
              value={data.customer?.name ?? 'Unavailable'}
            />
            <Metadata label="Address" value={data.site.address} />
          </Section>

          <Section title="SITE CONTACT">
            {data.contact ? (
              <>
                <Metadata label="Name" value={data.contact.name} />
                <Metadata label="Role" value={data.contact.role} />
                <Metadata label="Email" value={data.contact.email} />
              </>
            ) : (
              <View style={styles.paddedBlock}>
                <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                  No contact information supplied.
                </Text>
              </View>
            )}
          </Section>

          <Section title="OPERATIONAL DETAILS">
            <View style={styles.paddedBlock}>
              <Text variant="body" style={{ color: colors.ink }}>
                {data.operationalNotes ?? 'No operational details supplied.'}
              </Text>
            </View>
          </Section>

          <Section title={`EQUIPMENT AT THIS SITE (${data.assets.length})`}>
            {data.assets.length ? (
              data.assets.map((asset) => (
                <ActionRow
                  key={asset.id}
                  title={`${asset.reference} · ${asset.name}`}
                  onPress={() =>
                    router.push({
                      pathname: '/assets/[id]',
                      params: { id: asset.id },
                    })
                  }
                />
              ))
            ) : (
              <View style={styles.paddedBlock}>
                <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                  No assets are listed for this site.
                </Text>
              </View>
            )}
          </Section>

          <AssociatedWorkOrders
            jobs={data.workOrders}
            site={data.site.name}
            assets={data.assets}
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
});
