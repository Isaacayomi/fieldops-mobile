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
import { useWorkspace } from '../auth/SessionProvider';
import { useWorkspaceScope } from '../auth/useWorkspaceScope';
import { AssociatedWorkOrders } from './AssociatedWorkOrders';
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
          <Notice>
            Fictional equipment and service records. This is not a complete
            server service history.
          </Notice>
          <Section title="Identification">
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
              <Text>No further identification supplied.</Text>
            )}
          </Section>
          <Section title="Location">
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
              <Text>Site information unavailable.</Text>
            )}
          </Section>
          <Section title="Service history">
            <Text variant="metadata">
              Sample records for this technician in the active workspace.
            </Text>
            {data.serviceHistory.length ? (
              data.serviceHistory.map((record) => (
                <Section
                  key={record.id}
                  title={new Intl.DateTimeFormat('en-GB', {
                    timeZone: timezone,
                    dateStyle: 'medium',
                  }).format(new Date(record.servicedAt))}
                >
                  <Text>{record.summary}</Text>
                </Section>
              ))
            ) : (
              <StatePanel
                title="No service records available"
                message="No sample history has been supplied for this asset and technician."
              />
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
