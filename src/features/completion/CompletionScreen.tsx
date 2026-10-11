import { useState } from 'react';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import {
  Notice,
  Section,
  ActionRow,
  StatePanel,
  Metadata,
} from '@/shared/ui/Operational';
import { useJob, useDraft } from '../work-orders/hooks';
import { executionHref } from '../work-orders/navigation';
import { validateResponse } from '../checklists/validation';
import { localCommands } from '@/services';
import { SignaturePad } from './SignaturePad';
import { StatusLabel } from '../work-orders/components/JobRow';
export function CompletionScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const [signing, setSigning] = useState(false);
  if (!data)
    return (
      <Page title="Job completion" back>
        <StatePanel
          title={loading ? 'Loading requirements…' : 'Requirements unavailable'}
          message={error}
          busy={loading}
          onRetry={retry}
        />
      </Page>
    );
  const required = data.checklist?.items.filter((i) => i.required) ?? [];
  const missing = required.filter((i) =>
    validateResponse(i, draft.responses[i.id]),
  );
  const open = (task: 'checklist' | 'evidence') =>
    router.push(executionHref(id, task));
  return (
    <Page title={data.workOrder.reference} subtitle="Review completion" back>
      <Text variant="recordTitle">{data.workOrder.title}</Text>
      <StatusLabel status={data.workOrder.status} />
      <Metadata label="Site" value={data.site?.name ?? 'Site unavailable'} />
      <Metadata
        label="Asset"
        value={
          data.asset
            ? `${data.asset.reference} · ${data.asset.name}`
            : 'Asset unavailable'
        }
      />
      <Section title="Requirements review">
        <ActionRow
          title="Checklist"
          detail={
            data.checklist
              ? `${required.length - missing.length} / ${required.length} sample required responses valid`
              : 'Checklist definition unavailable'
          }
          onPress={() => open('checklist')}
        />
        <ActionRow
          title="Evidence"
          detail={`${draft.evidence.length} session photos · required policy not configured`}
          onPress={() => open('evidence')}
        />
        <Text>Notes: {draft.notes || 'No session note'}</Text>
      </Section>
      <Notice>
        Completion is unavailable until permissions, evidence requirements and
        signature timing are approved. No server status will change.
      </Notice>
      <Button label="Mark work completed" disabled onPress={() => {}} />
      <Section title="Customer acknowledgement">
        {signing ? (
          <SignaturePad
            onCancel={() => setSigning(false)}
            onSave={async (paths) => {
              await localCommands.saveSignature(scope, id, paths);
              setSigning(false);
            }}
          />
        ) : (
          <>
            <Text>
              {draft.signature.length
                ? 'Signature retained in this mock session only.'
                : 'No customer signature captured.'}
            </Text>
            <Button
              label="Preview signature capture"
              variant="secondary"
              onPress={() => setSigning(true)}
            />
          </>
        )}
        <Text variant="metadata">
          Signature capture, work completion, and customer confirmation are
          separate actions.
        </Text>
        <Button
          label="Confirm customer acknowledgement"
          disabled
          onPress={() => {}}
        />
      </Section>
      <Text variant="metadata">
        The job is not automatically closed. No signature omission or waiver is
        offered.
      </Text>
    </Page>
  );
}
