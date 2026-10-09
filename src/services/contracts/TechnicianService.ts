import type {
  Asset,
  Site,
  Technician,
  WorkOrderSnapshot,
} from '../../features/work-orders/model';
import type { ChecklistDefinition } from '../../features/checklists/model';
export type RequestScope = { organizationId: string; technicianId: string };
export type Page<T> = { items: readonly T[]; nextCursor: string | null };
// Read-only until permission and mutation rules have been approved.
export interface TechnicianService {
  listAssignedWorkOrders(
    scope: RequestScope,
    cursor?: string,
  ): Promise<Page<WorkOrderSnapshot>>;
  getWorkOrder(
    scope: RequestScope,
    id: string,
  ): Promise<WorkOrderSnapshot | null>;
  getSite(scope: RequestScope, id: string): Promise<Site | null>;
  getAsset(scope: RequestScope, id: string): Promise<Asset | null>;
  getTechnician(scope: RequestScope): Promise<Technician | null>;
  getChecklist(
    scope: RequestScope,
    id: string,
  ): Promise<ChecklistDefinition | null>;
}
