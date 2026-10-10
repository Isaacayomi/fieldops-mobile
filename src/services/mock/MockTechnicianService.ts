import type {
  TechnicianService,
  RequestScope,
} from '../contracts/TechnicianService';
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
  async listAssignedWorkOrders(scope: RequestScope, cursor?: string) {
    const offset = cursor === undefined ? 0 : Number(cursor);
    if (!Number.isSafeInteger(offset) || offset < 0)
      throw new Error('Invalid mock cursor');
    const records = workOrders.filter(
      (w) =>
        w.organizationId === scope.organizationId &&
        w.assignedTechnicianId === scope.technicianId,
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
    const workOrder = workOrders.find(
      (w) =>
        w.id === id &&
        w.organizationId === scope.organizationId &&
        w.assignedTechnicianId === scope.technicianId,
    );
    return workOrder
      ? clone({
          workOrder,
          syncStatus: 'synced' as const,
          fetchedAt: fixtureClock,
        })
      : null;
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
  async getChecklist(scope: RequestScope, id: string) {
    return clone(
      checklistDefinitions.find(
        (c) => c.id === id && c.organizationId === scope.organizationId,
      ) ?? null,
    );
  }
}
