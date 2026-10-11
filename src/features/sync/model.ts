import type { TenantRecord } from '../work-orders/model';
// Demonstration records only. These are NOT a durable outbox or server audit events.
export type SyncPreviewOperation = TenantRecord & {
  technicianId: string;
  workOrderId: string;
  label: string;
  status: 'pending' | 'failed';
  error: string | null;
};
