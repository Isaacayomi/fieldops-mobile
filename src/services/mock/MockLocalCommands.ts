import type {
  LocalCommandService,
  JobDraft,
  EvidenceDraft,
} from '../contracts/LocalCommandService';
import type {
  TechnicianService,
  RequestScope,
} from '../contracts/TechnicianService';
import type { ChecklistResponse } from '../../features/checklists/model';
const empty: JobDraft = {
  responses: {},
  notes: '',
  evidence: [],
  signature: [],
};
export class MockLocalCommands implements LocalCommandService {
  private drafts = new Map<string, JobDraft>();
  private revision = 0;
  private generation = 0;
  private listeners = new Set<() => void>();
  constructor(private reads: TechnicianService) {}
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getRevision = () => this.revision;
  private emit() {
    this.revision++;
    this.listeners.forEach((fn) => fn());
  }
  private key(scope: RequestScope, id: string) {
    return JSON.stringify([scope.organizationId, scope.technicianId, id]);
  }
  getDraft(scope: RequestScope, id: string): JobDraft {
    return JSON.parse(
      JSON.stringify(this.drafts.get(this.key(scope, id)) ?? empty),
    ) as JobDraft;
  }
  listDrafts(
    scope: RequestScope,
  ): readonly { workOrderId: string; draft: JobDraft }[] {
    const items = [];
    for (const storedKey of this.drafts.keys()) {
      const [organizationId, technicianId, workOrderId] = JSON.parse(
        storedKey,
      ) as [string, string, string];
      if (
        organizationId === scope.organizationId &&
        technicianId === scope.technicianId
      ) {
        items.push({ workOrderId, draft: this.getDraft(scope, workOrderId) });
      }
    }
    return items;
  }
  private async update(
    scope: RequestScope,
    id: string,
    patch: Partial<JobDraft> | ((draft: JobDraft) => Partial<JobDraft>),
  ) {
    const generation = this.generation;
    if (!(await this.reads.getWorkOrder(scope, id)))
      throw new Error('This job is not assigned in the active workspace.');
    if (generation !== this.generation)
      throw new Error('Session ended before the draft was retained.');
    const current = this.getDraft(scope, id);
    this.drafts.set(this.key(scope, id), {
      ...current,
      ...(typeof patch === 'function' ? patch(current) : patch),
    });
    this.emit();
  }
  async saveResponses(
    scope: RequestScope,
    id: string,
    responses: Record<string, ChecklistResponse>,
  ) {
    if (
      Object.entries(responses).some(
        ([key, r]) =>
          key !== r.itemId ||
          (r.type === 'numeric' &&
            r.value !== null &&
            !Number.isFinite(r.value)),
      )
    )
      throw new Error('Invalid checklist response.');
    await this.update(scope, id, {
      responses: JSON.parse(JSON.stringify(responses)) as Record<
        string,
        ChecklistResponse
      >,
    });
  }
  async saveNote(scope: RequestScope, id: string, notes: string) {
    await this.update(scope, id, { notes });
  }
  async addEvidence(
    scope: RequestScope,
    id: string,
    evidence: Omit<EvidenceDraft, 'id'>,
  ) {
    if (!evidence.uri) throw new Error('Photo is unavailable.');
    await this.update(scope, id, (current) => ({
      evidence: [
        ...current.evidence,
        { ...evidence, id: `photo-${Date.now()}-${Math.random()}` },
      ],
    }));
  }
  async saveSignature(
    scope: RequestScope,
    id: string,
    signature: readonly string[],
  ) {
    if (!signature.length) throw new Error('Draw a signature first.');
    await this.update(scope, id, { signature: [...signature] });
  }
  clear() {
    this.generation++;
    this.drafts.clear();
    this.emit();
  }
}
