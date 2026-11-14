import type {
  Asset,
  Site,
  Technician,
  WorkOrderSnapshot,
  LifecycleStatus,
  BlockedCategory,
} from '../../features/work-orders/model';
import type {
  ChecklistDefinition,
  ChecklistResponse,
} from '../../features/checklists/model';
export type RequestScope = { organizationId: string; technicianId: string };
export type Page<T> = { items: readonly T[]; nextCursor: string | null };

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
    id: string | null,
  ): Promise<ChecklistDefinition | null>;
  updateStatus(
    scope: RequestScope,
    id: string,
    status: LifecycleStatus,
    notes?: string,
  ): Promise<WorkOrderSnapshot>;
  reportBlocked(
    scope: RequestScope,
    id: string,
    category: BlockedCategory,
    notes: string,
  ): Promise<WorkOrderSnapshot>;
  submitChecklist(
    scope: RequestScope,
    id: string,
    responses: Record<string, ChecklistResponse>,
  ): Promise<void>;
  addEvidence(
    scope: RequestScope,
    id: string,
    context: 'Before' | 'After',
    fileUri: string,
    caption?: string,
    options?: {
      type?: 'photo' | 'document';
      mimeType?: string;
      fileName?: string;
      fileSizeBytes?: number;
      fileData?: string;
    },
  ): Promise<void>;
  submitSignature(
    scope: RequestScope,
    id: string,
    signerName: string,
    signerRoleOrTitle: string,
    signatureVectorSvg: string,
  ): Promise<void>;
}
