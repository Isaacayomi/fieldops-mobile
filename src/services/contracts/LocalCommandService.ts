import type { RequestScope } from './TechnicianService';
import type { ChecklistResponse } from '../../features/checklists/model';
export type EvidenceDraft = {
  id: string;
  context: 'Before' | 'After';
  uri: string;
  type?: 'photo' | 'document';
  mimeType?: string;
  fileName?: string;
  fileSizeBytes?: number;
};
export type JobDraft = {
  responses: Record<string, ChecklistResponse>;
  notes: string;
  evidence: readonly EvidenceDraft[];
  signature: readonly string[];
};
export interface LocalCommandService {
  getDraft(scope: RequestScope, id: string): JobDraft;
  listDrafts(
    scope: RequestScope,
  ): readonly { workOrderId: string; draft: JobDraft }[];
  saveResponses(
    scope: RequestScope,
    id: string,
    responses: Record<string, ChecklistResponse>,
  ): Promise<void>;
  saveNote(scope: RequestScope, id: string, note: string): Promise<void>;
  addEvidence(
    scope: RequestScope,
    id: string,
    evidence: Omit<EvidenceDraft, 'id'>,
  ): Promise<void>;
  saveSignature(
    scope: RequestScope,
    id: string,
    paths: readonly string[],
  ): Promise<void>;
  clear(): void;
}
