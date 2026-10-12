import type { JobDraft } from '../../services/contracts/LocalCommandService';
export function describeDraft(draft: JobDraft): string {
  const parts: string[] = [];
  const responses = Object.values(draft.responses).filter(
    (response) => response.value !== null && response.value !== '',
  ).length;
  if (responses) parts.push(`${responses} checklist responses`);
  if (draft.notes.trim()) parts.push('Work note');
  if (draft.evidence.length)
    parts.push(`${draft.evidence.length} temporary photo references`);
  if (draft.signature.length) parts.push('Signature drawing');
  return parts.join(' · ');
}
