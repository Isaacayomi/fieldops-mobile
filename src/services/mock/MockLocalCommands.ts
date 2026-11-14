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
import { defaultStorage, type StorageDriver } from '../storage/DraftStorage';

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

  constructor(
    private reads: TechnicianService,
    private storage: StorageDriver = defaultStorage,
  ) {
    void this.rehydrate();
  }

  async rehydrate(): Promise<void> {
    try {
      const allKeys = await this.storage.getAllKeys();
      const draftKeys = allKeys.filter((k) => k.startsWith('fieldops:draft:'));
      for (const k of draftKeys) {
        const raw = await this.storage.getItem(k);
        if (raw) {
          const mapKey = k.replace(/^fieldops:draft:/, '');
          const parsed = JSON.parse(raw) as JobDraft;
          this.drafts.set(mapKey, parsed);
        }
      }
      this.emit();
    } catch {
      // Rehydration errors fall back to existing memory state
    }
  }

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

  private storageKey(key: string) {
    return `fieldops:draft:${key}`;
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
    const updated: JobDraft = {
      ...current,
      ...(typeof patch === 'function' ? patch(current) : patch),
    };
    const key = this.key(scope, id);
    this.drafts.set(key, updated);
    this.emit();

    try {
      await this.storage.setItem(this.storageKey(key), JSON.stringify(updated));
    } catch {
      // In-memory retains update even if storage write fails
    }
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

  async purgeAll() {
    this.generation++;
    for (const key of this.drafts.keys()) {
      await this.storage.removeItem(this.storageKey(key));
    }
    this.drafts.clear();
    this.emit();
  }
}
