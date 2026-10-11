import { useCallback } from 'react';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import {
  Section,
  Metadata,
  ActionRow,
  Notice,
  StatePanel,
} from '@/shared/ui/Operational';
import { mobileSupportService } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { AssociatedWorkOrders } from './AssociatedWorkOrders';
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
          <Notice>Fictional site information · no backend connection.</Notice>
          <Section title="Location">
            <Metadata label="Site" value={data.site.name} />
            <Metadata
              label="Customer"
              value={data.customer?.name ?? 'Unavailable'}
            />
            <Text>{data.site.address}</Text>
          </Section>
          <Section title="Site contact">
            {data.contact ? (
              <>
                <Metadata label="Name" value={data.contact.name} />
                <Metadata label="Role" value={data.contact.role} />
                <Metadata label="Email" value={data.contact.email} />
              </>
            ) : (
              <Text>No contact information supplied.</Text>
            )}
          </Section>
          <Section title="Operational details">
            <Text>
              {data.operationalNotes ?? 'No operational details supplied.'}
            </Text>
          </Section>
          <Section title="Equipment">
            {data.assets.length ? (
              data.assets.map((asset) => (
                <ActionRow
                  key={asset.id}
                  title={`${asset.reference} · ${asset.name}`}
                  detail="View equipment and service history"
                  onPress={() =>
                    router.push({
                      pathname: '/assets/[id]',
                      params: { id: asset.id },
                    })
                  }
                />
              ))
            ) : (
              <Text>No assets are listed for this site.</Text>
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
