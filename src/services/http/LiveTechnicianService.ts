import type {
  ChecklistDefinition,
  ChecklistResponse,
} from '../../features/checklists/model';
import type {
  Asset,
  BlockedCategory,
  LifecycleStatus,
  Site,
  Technician,
  WorkOrderSnapshot,
} from '../../features/work-orders/model';
import type {
  BackendWorkOrder,
  BackendWorkOrderStatus,
  MobileBackendClient,
} from '../api/backendClient';
import type {
  Page,
  RequestScope,
  TechnicianService,
} from '../contracts/TechnicianService';

const STATUS_TO_MOBILE: Record<BackendWorkOrderStatus, LifecycleStatus> = {
  DRAFT: 'Draft',
  ASSIGNED: 'Assigned',
  ACCEPTED: 'Accepted',
  EN_ROUTE: 'En route',
  ON_SITE: 'On site',
  WORK_COMPLETED: 'Work completed',
  CUSTOMER_CONFIRMED: 'Customer confirmed',
  CLOSED: 'Closed',
  CANCELLED: 'Closed',
};

const MOBILE_TO_STATUS: Record<LifecycleStatus, BackendWorkOrderStatus> = {
  Draft: 'DRAFT',
  Assigned: 'ASSIGNED',
  Accepted: 'ACCEPTED',
  'En route': 'EN_ROUTE',
  'On site': 'ON_SITE',
  'Work completed': 'WORK_COMPLETED',
  'Customer confirmed': 'CUSTOMER_CONFIRMED',
  Closed: 'CLOSED',
};

const DEFAULT_CHECKLIST_ITEMS: ChecklistDefinition['items'] = [
  {
    id: 'safety_clearance',
    label: 'Site safety clearance & lockout/tagout verified',
    type: 'yesNo',
    required: true,
  },
  {
    id: 'site_access_verified',
    label: 'Site access & work area confirmed',
    type: 'yesNo',
    required: true,
  },
  {
    id: 'equipment_reading',
    label: 'Operating reading (pressure / temp / voltage)',
    type: 'numeric',
    required: false,
  },
  {
    id: 'inspection_notes',
    label: 'Inspection findings & corrective action',
    type: 'text',
    required: true,
  },
];

const mapWorkOrderSnapshot = (
  wo: BackendWorkOrder,
  fallbackTechnicianId: string,
): WorkOrderSnapshot => {
  const activeAssignment = wo.assignments?.find(
    (a) => a.status === 'PENDING' || a.status === 'ACCEPTED',
  );
  const blockedState =
    wo.blocker && wo.blocker.isBlocked
      ? {
          isBlocked: true,
          category: (wo.blocker.category as BlockedCategory) || 'Other',
          notes: wo.blocker.notes,
          blockedAt: wo.blocker.blockedAt,
        }
      : undefined;

  return {
    workOrder: {
      id: wo.id,
      organizationId: wo.organizationId,
      reference: wo.referenceNumber,
      title: wo.title,
      instructions: wo.instructions ?? '',
      siteId: wo.siteId,
      assetId: wo.assetId,
      assignedTechnicianId: activeAssignment?.technicianId ?? '', 
      checklistDefinitionId: wo.id,
      status: STATUS_TO_MOBILE[wo.status],
      dueAt: wo.dueDate,
      ...(blockedState ? { blockedState } : {}),
      createdAt: wo.createdAt,
      updatedAt: wo.updatedAt,
    },
    syncStatus: 'synced',
    fetchedAt: new Date().toISOString(),
  };
};

export class LiveTechnicianService implements TechnicianService {
  constructor(private readonly client: MobileBackendClient) {}

  private async scopeClient(scope: RequestScope): Promise<void> {
    await this.client.setOrganizationId(scope.organizationId);
  }

  async listAssignedWorkOrders(
    scope: RequestScope,
    cursor?: string,
  ): Promise<Page<WorkOrderSnapshot>> {
    await this.scopeClient(scope);
    const page = cursor ? Number(cursor) : 1;
    const { items, pagination } = await this.client.listWorkOrders(
      Number.isFinite(page) && page > 0 ? page : 1,
      20,
    );

    const visible = items.filter((wo) => {
      if (wo.status === 'DRAFT') return false;
      const activeAssignment = wo.assignments?.find(
        (a) => a.status === 'PENDING' || a.status === 'ACCEPTED',
      );
      return activeAssignment?.technicianId === scope.technicianId;
    });
    return {
      items: visible.map((wo) => mapWorkOrderSnapshot(wo, scope.technicianId)),
      nextCursor:
        pagination.page < pagination.totalPages
          ? String(pagination.page + 1)
          : null,
    };
  }

  async getWorkOrder(
    scope: RequestScope,
    id: string,
  ): Promise<WorkOrderSnapshot | null> {
    await this.scopeClient(scope);
    try {
      const { workOrder } = await this.client.getWorkOrder(id);
      return mapWorkOrderSnapshot(workOrder, scope.technicianId);
    } catch {
      return null;
    }
  }

  async getSite(scope: RequestScope, id: string): Promise<Site | null> {
    await this.scopeClient(scope);
    try {
      const { site } = await this.client.getSite(id);
      return {
        id: site.id,
        organizationId: site.organizationId,
        customerId: site.customerId,
        name: site.name,
        address: [
          site.addressLine1,
          site.addressLine2,
          site.city,
          site.stateOrProvince,
          site.postalCode,
        ]
          .filter(Boolean)
          .join(', '),
        createdAt: site.createdAt,
        updatedAt: site.updatedAt,
      };
    } catch {
      return null;
    }
  }

  async getAsset(scope: RequestScope, id: string): Promise<Asset | null> {
    await this.scopeClient(scope);
    try {
      const { asset } = await this.client.getAsset(id);
      return {
        id: asset.id,
        organizationId: asset.organizationId,
        siteId: asset.siteId,
        name: asset.name,
        reference: asset.assetTag ?? asset.id.slice(0, 8).toUpperCase(),
        createdAt: asset.createdAt,
        updatedAt: asset.updatedAt,
      };
    } catch {
      return null;
    }
  }

  async getTechnician(scope: RequestScope): Promise<Technician | null> {
    try {
      const me = await this.client.getMe();
      return {
        id: me.user.id,
        organizationId: scope.organizationId,
        name: `${me.user.firstName} ${me.user.lastName}`.trim(),
        role: 'technician',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }

  async getChecklist(
    scope: RequestScope,
    id: string | null,
  ): Promise<ChecklistDefinition | null> {
    if (!id) return null;
    await this.scopeClient(scope);
    try {
      const { workOrder } = await this.client.getWorkOrder(id);
      const baseKeys = new Set(DEFAULT_CHECKLIST_ITEMS.map((item) => item.id));
      const extraItems: ChecklistDefinition['items'] = (
        workOrder.checklistResponses ?? []
      )
        .filter((res) => !baseKeys.has(res.itemKey))
        .map((res) => ({
          id: res.itemKey,
          label: res.itemPrompt,
          type:
            res.responseType === 'YES_NO'
              ? 'yesNo'
              : res.responseType === 'NUMBER'
                ? 'numeric'
                : 'text',
          required: false,
        }));

      return {
        id: workOrder.id,
        organizationId: workOrder.organizationId,
        version: 1,
        title: `${workOrder.referenceNumber} Inspection Checklist`,
        items: [...DEFAULT_CHECKLIST_ITEMS, ...extraItems],
        createdAt: workOrder.createdAt,
        updatedAt: workOrder.updatedAt,
      };
    } catch {
      const now = new Date().toISOString();
      return {
        id,
        organizationId: scope.organizationId,
        version: 1,
        title: 'Field Inspection Checklist',
        items: DEFAULT_CHECKLIST_ITEMS,
        createdAt: now,
        updatedAt: now,
      };
    }
  }

  async updateStatus(
    scope: RequestScope,
    id: string,
    status: LifecycleStatus,
    notes?: string,
  ): Promise<WorkOrderSnapshot> {
    await this.scopeClient(scope);
    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `mob-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const { workOrder } = await this.client.transitionWorkOrder(
      id,
      MOBILE_TO_STATUS[status],
      notes,
      idempotencyKey,
    );
    return mapWorkOrderSnapshot(workOrder, scope.technicianId);
  }

  async reportBlocked(
    scope: RequestScope,
    id: string,
    category: BlockedCategory,
    notes: string,
  ): Promise<WorkOrderSnapshot> {
    await this.scopeClient(scope);
    const { workOrder, blocker } = await this.client.reportWorkOrderBlocked(
      id,
      category,
      notes,
    );
    return mapWorkOrderSnapshot({ ...workOrder, blocker }, scope.technicianId);
  }

  async submitChecklist(
    scope: RequestScope,
    id: string,
    responses: Record<string, ChecklistResponse>,
  ): Promise<void> {
    await this.scopeClient(scope);
    for (const [key, res] of Object.entries(responses)) {
      await this.client.submitChecklist(id, {
        itemKey: key,
        itemPrompt: key,
        responseType:
          res.type === 'yesNo'
            ? 'YES_NO'
            : res.type === 'numeric'
              ? 'NUMBER'
              : 'TEXT',
        ...(res.type === 'yesNo' && res.value !== null
          ? { boolValue: res.value }
          : {}),
        ...(res.type === 'numeric' && res.value !== null
          ? { numValue: res.value }
          : {}),
        ...(res.type === 'text' ? { textValue: res.value } : {}),
      });
    }
  }

  async addEvidence(
    scope: RequestScope,
    id: string,
    context: 'Before' | 'After',
    fileUri: string,
    caption?: string,
    options?: {
      mimeType?: string;
      fileSizeBytes?: number;
    },
  ): Promise<void> {
    await this.scopeClient(scope);
    const contentType =
      options?.mimeType === 'image/png' ||
      options?.mimeType === 'image/webp' ||
      options?.mimeType === 'application/pdf'
        ? options.mimeType
        : 'image/jpeg';
    const fileSizeBytes = options?.fileSizeBytes ?? 1024;

    const presigned = await this.client.presignEvidenceUpload(
      id,
      contentType,
      fileSizeBytes,
    );

    await this.client.recordEvidence(id, {
      stage: context === 'Before' ? 'BEFORE' : 'AFTER',
      storageUrl: fileUri.startsWith('http') ? fileUri : presigned.publicUrl,
      ...(caption !== undefined ? { caption } : {}),
    });
  }

  async submitSignature(
    scope: RequestScope,
    id: string,
    signerName: string,
    signerRoleOrTitle: string,
    signatureVectorSvg: string,
  ): Promise<void> {
    await this.scopeClient(scope);
    await this.client.recordSignature(id, {
      signerName,
      signerTitle: signerRoleOrTitle,
      signatureImageUrl: signatureVectorSvg.startsWith('http')
        ? signatureVectorSvg
        : `https://storage.fieldops.local/signatures/${encodeURIComponent(id)}.svg`,
    });
  }
}
