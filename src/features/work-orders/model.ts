import type { BlockedCategory, BlockedState } from '../../services/api';
export type { BlockedCategory, BlockedState };

export type OrganizationRole =
  'owner' | 'manager' | 'dispatcher' | 'technician';
export type LifecycleStatus =
  | 'Draft'
  | 'Assigned'
  | 'Accepted'
  | 'En route'
  | 'On site'
  | 'Work completed'
  | 'Customer confirmed'
  | 'Closed';
// This is transport/local persistence state, never a lifecycle transition.
export type SyncStatus = 'synced' | 'pending' | 'syncing' | 'failed';
export type AuditMetadata = { createdAt: string; updatedAt: string };
export type TenantRecord = AuditMetadata & {
  id: string;
  organizationId: string;
};
export type Technician = TenantRecord & { name: string; role: 'technician' };
export type Customer = TenantRecord & { name: string };
export type Site = TenantRecord & {
  customerId: string;
  name: string;
  address: string;
  latitude?: number | undefined;
  longitude?: number | undefined;
};
export type Asset = TenantRecord & {
  siteId: string;
  name: string;
  reference: string;
};
export type WorkOrder = TenantRecord & {
  reference: string;
  title: string;
  instructions: string;
  siteId: string;
  assetId: string | null;
  assignedTechnicianId: string;
  checklistDefinitionId: string | null;
  status: LifecycleStatus;
  dueAt: string | null;
  blockedState?: BlockedState | undefined;
};
export type WorkOrderSnapshot = {
  workOrder: WorkOrder;
  syncStatus: SyncStatus;
  fetchedAt: string;
};
