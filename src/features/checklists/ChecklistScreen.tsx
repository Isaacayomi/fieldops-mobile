import { useState } from 'react';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { Notice, StatePanel, Section } from '@/shared/ui/Operational';
import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
import { useJob, useDraft } from '../work-orders/hooks';
import { localCommands } from '@/services';
import { validateResponse } from './validation';
import { ChecklistInput } from './ChecklistInput';
export function ChecklistScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const [responses, setResponses] = useState(draft.responses);
  const [raw, setRaw] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.values(draft.responses)
        .filter((r) => r.type === 'numeric')
        .map((r) => [
          r.itemId,
          r.type === 'numeric' && r.value !== null ? String(r.value) : '',
        ]),
    ),
  );
  const [dirty, setDirty] = useState(false);
  const [review, setReview] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useDiscardGuard(dirty);
  if (!data)
    return (
      <Page title="Checklist" back>
        <StatePanel
          title={loading ? 'Loading checklist…' : 'Checklist unavailable'}
          message={error}
          busy={loading}
          onRetry={retry}
        />
      </Page>
    );
  const items = data.checklist?.items ?? [];
  const errors = items.map((i) => validateResponse(i, responses[i.id]));
  const answered = items.filter((i) => {
    const r = responses[i.id];
    return r?.type === 'text' ? r.value.trim() !== '' : r && r.value !== null;
  }).length;
  const save = async () => {
    setReview(true);
    if (
      Object.values(responses).some(
        (r) =>
          r.type === 'numeric' && r.value !== null && !Number.isFinite(r.value),
      )
    ) {
      setMessage('Resolve highlighted responses before saving this draft.');
      return;
    }
    setBusy(true);
    try {
      await localCommands.saveResponses(scope, id, responses);
      setDirty(false);
      setMessage(
        'Draft retained for this session · not saved offline or synchronized.',
      );
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page
      title={data.workOrder.reference}
      subtitle={data.checklist?.title ?? 'Checklist'}
      back
      footer={
        <Button
          label="Save session draft"
          busy={busy}
          onPress={() => void save()}
        />
      }
    >
      <Text>
        {answered} / {items.length} answered
      </Text>
      <Notice>
        Draft only · saving does not complete the job. Unsaved edits are
        discarded only with confirmation.
      </Notice>
      {!items.length && <StatePanel title="No checklist attached" />}
      {items.map((item, index) => (
        <Section
          key={item.id}
          title={`${index + 1}. ${item.type === 'numeric' ? 'Reading' : item.type === 'yesNo' ? 'Inspection' : 'Observation'}`}
        >
          <ChecklistInput
            item={item}
            response={responses[item.id]}
            raw={raw[item.id] ?? ''}
            error={review ? (errors[index] ?? null) : null}
            onChange={(response, value) => {
              setResponses((prev) => ({ ...prev, [item.id]: response }));
              if (value !== undefined)
                setRaw((prev) => ({ ...prev, [item.id]: value }));
              setDirty(true);
              setMessage('');
            }}
          />
        </Section>
      ))}
      {message && <Text accessibilityLiveRegion="polite">{message}</Text>}
    </Page>
  );
}
