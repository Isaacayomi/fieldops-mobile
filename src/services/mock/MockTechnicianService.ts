import type {
  TechnicianService,
  RequestScope,
} from '../contracts/TechnicianService';
import type {
  WorkOrder,
  WorkOrderSnapshot,
  LifecycleStatus,
  BlockedCategory,
} from '../../features/work-orders/model';
import type { ChecklistResponse } from '../../features/checklists/model';
import {
  assets,
  sites,
  technicians,
  workOrders,
  checklistDefinitions,
  fixtureClock,
} from './fixtures';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

// Scope filtering is fixture behavior, not a substitute for backend RBAC.
export class MockTechnicianService implements TechnicianService {
  private sessionOverrides = new Map<string, Partial<WorkOrder>>();

  private getEffectiveWorkOrder(base: WorkOrder): WorkOrder {
    const override = this.sessionOverrides.get(base.id);
    return override ? ({ ...base, ...override } as WorkOrder) : base;
  }

  async listAssignedWorkOrders(scope: RequestScope, cursor?: string) {
    const offset = cursor === undefined ? 0 : Number(cursor);
    if (!Number.isSafeInteger(offset) || offset < 0)
      throw new Error('Invalid mock cursor');

    // Unassigned Drafts must never appear in the technician app
    const records = workOrders
      .map((w) => this.getEffectiveWorkOrder(w))
      .filter(
        (w) =>
          w.organizationId === scope.organizationId &&
          w.assignedTechnicianId === scope.technicianId &&
          w.status !== 'Draft',
      );

    const page = records.slice(offset, offset + 2);
    return clone({
      items: page.map((workOrder) => ({
        workOrder,
        syncStatus: 'synced' as const,
        fetchedAt: fixtureClock,
      })),
      nextCursor: offset + 2 < records.length ? String(offset + 2) : null,
    });
  }

  async getWorkOrder(scope: RequestScope, id: string) {
    const base = workOrders.find(
      (w) =>
        w.id === id &&
        w.organizationId === scope.organizationId &&
        w.assignedTechnicianId === scope.technicianId,
    );
    if (!base) return null;
    const workOrder = this.getEffectiveWorkOrder(base);
    return clone({
      workOrder,
      syncStatus: 'synced' as const,
      fetchedAt: fixtureClock,
    });
  }

  async updateStatus(
    scope: RequestScope,
    id: string,
    status: LifecycleStatus,
  ): Promise<WorkOrderSnapshot> {
    if (status === 'Customer confirmed') {
      throw new Error(
        'Forbidden: Technicians are not permitted to transition work orders to Customer confirmed',
      );
    }
    if (status === 'Closed') {
      throw new Error(
        'Forbidden: Only operations managers and owners may close a work order',
      );
    }
    const existing = await this.getWorkOrder(scope, id);
    if (!existing) throw new Error(`Work order ${id} not found`);
    const now = new Date().toISOString();
    const updatedWo: WorkOrder = {
      ...existing.workOrder,
      status,
      updatedAt: now,
    };
    this.sessionOverrides.set(id, updatedWo);
    return {
      workOrder: clone(updatedWo),
      syncStatus: 'synced',
      fetchedAt: now,
    };
  }

  async reportBlocked(
    scope: RequestScope,
    id: string,
    category: BlockedCategory,
    notes: string,
  ): Promise<WorkOrderSnapshot> {
    const existing = await this.getWorkOrder(scope, id);
    if (!existing) throw new Error(`Work order ${id} not found`);
    const now = new Date().toISOString();
    const updatedWo: WorkOrder = {
      ...existing.workOrder,
      blockedState: {
        isBlocked: true,
        category,
        notes,
        blockedAt: now,
      },
      updatedAt: now,
    };
    this.sessionOverrides.set(id, updatedWo);
    return {
      workOrder: clone(updatedWo),
      syncStatus: 'synced',
      fetchedAt: now,
    };
  }

  async submitChecklist(
    _scope: RequestScope,
    _id: string,
    _responses: Record<string, ChecklistResponse>,
  ): Promise<void> {
    return Promise.resolve();
  }

  async addEvidence(
    _scope: RequestScope,
    _id: string,
    _context: 'Before' | 'After',
    _fileUri: string,
    _caption?: string,
    _options?: {
      type?: 'photo' | 'document';
      mimeType?: string;
      fileName?: string;
      fileSizeBytes?: number;
      fileData?: string;
    },
  ): Promise<void> {
    return Promise.resolve();
  }

  async submitSignature(
    scope: RequestScope,
    id: string,
    signerName: string,
    signerRoleOrTitle: string,
    signatureVectorSvg: string,
  ): Promise<void> {
    const existing = await this.getWorkOrder(scope, id);
    if (!existing) throw new Error(`Work order ${id} not found`);
    if (
      !signerName.trim() ||
      !signerRoleOrTitle.trim() ||
      !signatureVectorSvg.trim()
    ) {
      throw new Error(
        'Signer name, role/title, and drawn signature vector are required.',
      );
    }
    const now = new Date().toISOString();
    // Authorized customer sign-off on technician device transitions job to Customer confirmed
    const updatedWo: WorkOrder = {
      ...existing.workOrder,
      status: 'Customer confirmed',
      updatedAt: now,
    };
    this.sessionOverrides.set(id, updatedWo);
    return Promise.resolve();
  }

  async getSite(scope: RequestScope, id: string) {
    return clone(
      sites.find(
        (s) => s.id === id && s.organizationId === scope.organizationId,
      ) ?? null,
    );
  }

  async getAsset(scope: RequestScope, id: string) {
    return clone(
      assets.find(
        (a) => a.id === id && a.organizationId === scope.organizationId,
      ) ?? null,
    );
  }

  async getTechnician(scope: RequestScope) {
    return clone(
      technicians.find(
        (t) =>
          t.id === scope.technicianId &&
          t.organizationId === scope.organizationId,
      ) ?? null,
    );
  }

  async getChecklist(scope: RequestScope, id: string | null) {
    if (!id) return null;
    return clone(
      checklistDefinitions.find(
        (c) => c.id === id && c.organizationId === scope.organizationId,
      ) ?? null,
    );
  }
}
