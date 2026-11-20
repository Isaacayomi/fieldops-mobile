import type {
  TechnicianService,
  RequestScope,
  Page,
} from '../contracts/TechnicianService';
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
  ChecklistItem,
  ChecklistResponse,
} from '../../features/checklists/model';
import { MockTechnicianService } from '../mock/MockTechnicianService';
import { FieldOpsApiClient } from '../api';

export type ServiceMode = 'http' | 'fixtures';
export type ConnectionStatus = 'connected' | 'error' | 'unconfigured';

export function resolveApiUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  let url = rawUrl.trim().replace(/\/+$/, '');
  if (!url) return '';

  try {
    if (url.includes('localhost') || url.includes('127.0.0.1')) {
      // Dynamically check Expo hostUri on native devices (Expo Go / standalone dev client)
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Constants = require('expo-constants')?.default;
      const hostUri =
        Constants?.expoConfig?.hostUri ?? Constants?.manifest?.debuggerHost;
      if (hostUri && typeof hostUri === 'string') {
        const host = hostUri.split(':')[0];
        if (host && host !== 'localhost' && host !== '127.0.0.1') {
          url = url.replace('localhost', host).replace('127.0.0.1', host);
        }
      }
    }
  } catch {
    // Keep raw URL in non-Expo / Node environments
  }

  return url;
}

export class HttpTechnicianService implements TechnicianService {
  private fallback: TechnicianService;
  private client: FieldOpsApiClient;
  private isConfigured: boolean;
  private baseUrl: string;
  private connectionStatus: ConnectionStatus;

  constructor(
    baseUrl?: string,
    fallback: TechnicianService = new MockTechnicianService(),
  ) {
    this.fallback = fallback;
    const url = baseUrl !== undefined ? baseUrl : process.env.EXPO_PUBLIC_API_URL;
    this.isConfigured = Boolean(url && url.trim().length > 0);
    this.baseUrl = resolveApiUrl(url || 'http://localhost:4001');
    this.connectionStatus = this.isConfigured ? 'connected' : 'unconfigured';
    this.client = new FieldOpsApiClient({
      baseUrl: this.baseUrl,
    });
  }

  public getServiceMode(): ServiceMode {
    return this.isConfigured ? 'http' : 'fixtures';
  }

  public getConnectionStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  async listAssignedWorkOrders(
    scope: RequestScope,
    cursor?: string,
  ): Promise<Page<WorkOrderSnapshot>> {
    if (!this.isConfigured) {
      return this.fallback.listAssignedWorkOrders(scope, cursor);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      this.client.setActor(scope.technicianId, 'Technician', 'technician');

      const allOrders = await this.client.listWorkOrders({
        organizationId: scope.organizationId,
        assignedTechnicianId: scope.technicianId,
      });

      // Technicians never see unassigned Drafts
      const orders = allOrders.filter((wo) => wo.status !== 'Draft');

      const offset = cursor === undefined ? 0 : Number(cursor);
      if (!Number.isSafeInteger(offset) || offset < 0) {
        throw new Error('Invalid cursor');
      }

      const pageSize = 10;
      const pageSlice = orders.slice(offset, offset + pageSize);
      const now = new Date().toISOString();

      const items: WorkOrderSnapshot[] = pageSlice.map((wo) => ({
        workOrder: {
          id: wo.id,
          organizationId: wo.organizationId,
          reference: wo.reference,
          title: wo.title,
          instructions: wo.instructions,
          siteId: wo.siteId,
          assetId: wo.assetId,
          assignedTechnicianId: wo.assignedTechnicianId ?? scope.technicianId,
          checklistDefinitionId: wo.checklistTemplateId ?? null,
          status: wo.status as any,
          dueAt: wo.dueAt,
          blockedState: wo.blockedState,
          createdAt: wo.createdAt,
          updatedAt: wo.updatedAt,
        },
        syncStatus: 'synced',
        fetchedAt: now,
      }));

      this.connectionStatus = 'connected';
      return {
        items,
        nextCursor:
          offset + pageSize < orders.length ? String(offset + pageSize) : null,
      };
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to list assigned work orders from ${this.baseUrl}: ${err.message}`,
      );
    }
  }

  async getWorkOrder(
    scope: RequestScope,
    id: string,
  ): Promise<WorkOrderSnapshot | null> {
    if (!this.isConfigured) {
      return this.fallback.getWorkOrder(scope, id);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      this.client.setActor(scope.technicianId, 'Technician', 'technician');

      const wo = await this.client.getWorkOrder(id);
      if (
        !wo ||
        wo.organizationId !== scope.organizationId ||
        wo.assignedTechnicianId !== scope.technicianId
      ) {
        return null;
      }

      this.connectionStatus = 'connected';
      return {
        workOrder: {
          id: wo.id,
          organizationId: wo.organizationId,
          reference: wo.reference,
          title: wo.title,
          instructions: wo.instructions,
          siteId: wo.siteId,
          assetId: wo.assetId,
          assignedTechnicianId: wo.assignedTechnicianId,
          checklistDefinitionId: wo.checklistTemplateId ?? null,
          status: wo.status as any,
          dueAt: wo.dueAt,
          blockedState: wo.blockedState,
          createdAt: wo.createdAt,
          updatedAt: wo.updatedAt,
        },
        syncStatus: 'synced',
        fetchedAt: new Date().toISOString(),
      };
    } catch (err: any) {
      if (err.message && err.message.includes('404')) {
        return null;
      }
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to get work order ${id} from ${this.baseUrl}: ${err.message}`,
      );
    }
  }

  async getSite(scope: RequestScope, id: string): Promise<Site | null> {
    if (!this.isConfigured) {
      return this.fallback.getSite(scope, id);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      const sites = await this.client.listSites({
        organizationId: scope.organizationId,
      });
      const site = sites.find((s) => s.id === id);
      if (!site) return null;

      this.connectionStatus = 'connected';
      return {
        id: site.id,
        organizationId: site.organizationId,
        customerId: site.customerId,
        name: site.name,
        address: site.address,
        latitude: site.latitude,
        longitude: site.longitude,
        createdAt: site.createdAt,
        updatedAt: site.updatedAt,
      };
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to get site ${id} from ${this.baseUrl}: ${err.message}`,
      );
    }
  }

  async getAsset(scope: RequestScope, id: string): Promise<Asset | null> {
    if (!this.isConfigured) {
      return this.fallback.getAsset(scope, id);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      const assets = await this.client.listAssets({
        organizationId: scope.organizationId,
      });
      const asset = assets.find((a) => a.id === id);
      if (!asset) return null;

      this.connectionStatus = 'connected';
      return {
        id: asset.id,
        organizationId: asset.organizationId,
        siteId: asset.siteId,
        name: asset.name,
        reference: asset.referenceTag,
        createdAt: asset.createdAt,
        updatedAt: asset.updatedAt,
      };
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to get asset ${id} from ${this.baseUrl}: ${err.message}`,
      );
    }
  }

  async getTechnician(scope: RequestScope): Promise<Technician | null> {
    if (!this.isConfigured) {
      return this.fallback.getTechnician(scope);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      const techs = await this.client.listTechnicians(scope.organizationId);
      const tech = techs.find((t) => t.id === scope.technicianId);
      if (!tech) return null;

      this.connectionStatus = 'connected';
      return {
        id: tech.id,
        organizationId: tech.organizationId,
        name: tech.name,
        role: 'technician',
        createdAt: tech.createdAt,
        updatedAt: tech.updatedAt,
      };
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to get technician ${scope.technicianId} from ${this.baseUrl}: ${err.message}`,
      );
    }
  }

  async getChecklist(
    scope: RequestScope,
    id: string | null,
  ): Promise<ChecklistDefinition | null> {
    if (!id) return null;
    if (!this.isConfigured) {
      return this.fallback.getChecklist(scope, id);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      const tpl = await this.client.getChecklistTemplate(id);
      if (!tpl) return null;

      const items: ChecklistItem[] = tpl.items.map((item) => {
        const base = {
          id: item.id,
          label: item.label,
          required: item.required,
          ...(item.instructions ? { instructions: item.instructions } : {}),
        };
        if (item.type === 'yesNo') {
          return { ...base, type: 'yesNo' as const };
        }
        if (item.type === 'text') {
          return {
            ...base,
            type: 'text' as const,
            ...(item.maxLength !== undefined
              ? { maxLength: item.maxLength }
              : {}),
          };
        }
        return {
          ...base,
          type: 'numeric' as const,
          ...(item.unit ? { unit: item.unit } : {}),
          ...(item.min !== undefined ? { min: item.min } : {}),
          ...(item.max !== undefined ? { max: item.max } : {}),
        };
      });

      this.connectionStatus = 'connected';
      return {
        id: tpl.id,
        organizationId: tpl.organizationId,
        version: tpl.version,
        title: tpl.title,
        items,
        createdAt: tpl.createdAt,
        updatedAt: tpl.updatedAt,
      };
    } catch (err: any) {
      if (err.message?.includes('not found') || err.message?.includes('404')) {
        return null;
      }
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to get checklist ${id} from ${this.baseUrl}: ${err.message}`,
      );
    }
  }

  async updateStatus(
    scope: RequestScope,
    id: string,
    status: LifecycleStatus,
    notes?: string,
  ): Promise<WorkOrderSnapshot> {
    if (!this.isConfigured) {
      return this.fallback.updateStatus(scope, id, status, notes);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      this.client.setActor(scope.technicianId, 'Technician', 'technician');
      const wo = await this.client.updateWorkOrderStatus(id, {
        status: status as any,
        ...(notes ? { notes } : {}),
      });

      this.connectionStatus = 'connected';
      return {
        workOrder: {
          id: wo.id,
          organizationId: wo.organizationId,
          reference: wo.reference,
          title: wo.title,
          instructions: wo.instructions,
          siteId: wo.siteId,
          assetId: wo.assetId,
          assignedTechnicianId: wo.assignedTechnicianId ?? scope.technicianId,
          checklistDefinitionId: wo.checklistTemplateId ?? null,
          status: wo.status as any,
          dueAt: wo.dueAt,
          blockedState: wo.blockedState,
          createdAt: wo.createdAt,
          updatedAt: wo.updatedAt,
        },
        syncStatus: 'synced',
        fetchedAt: new Date().toISOString(),
      };
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to update status for ${id}: ${err.message}`,
      );
    }
  }

  async reportBlocked(
    scope: RequestScope,
    id: string,
    category: BlockedCategory,
    notes: string,
  ): Promise<WorkOrderSnapshot> {
    if (!this.isConfigured) {
      return this.fallback.reportBlocked(scope, id, category, notes);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      this.client.setActor(scope.technicianId, 'Technician', 'technician');
      const wo = await this.client.reportBlocked(id, {
        category,
        notes,
      });

      this.connectionStatus = 'connected';
      return {
        workOrder: {
          id: wo.id,
          organizationId: wo.organizationId,
          reference: wo.reference,
          title: wo.title,
          instructions: wo.instructions,
          siteId: wo.siteId,
          assetId: wo.assetId,
          assignedTechnicianId: wo.assignedTechnicianId ?? scope.technicianId,
          checklistDefinitionId: wo.checklistTemplateId ?? null,
          status: wo.status as any,
          dueAt: wo.dueAt,
          blockedState: wo.blockedState,
          createdAt: wo.createdAt,
          updatedAt: wo.updatedAt,
        },
        syncStatus: 'synced',
        fetchedAt: new Date().toISOString(),
      };
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to report block for ${id}: ${err.message}`,
      );
    }
  }

  async submitChecklist(
    scope: RequestScope,
    id: string,
    responses: Record<string, ChecklistResponse>,
  ): Promise<void> {
    if (!this.isConfigured) {
      return this.fallback.submitChecklist(scope, id, responses);
    }

    try {
      this.client.setOrganization(scope.organizationId);
      this.client.setActor(scope.technicianId, 'Technician', 'technician');
      await this.client.submitChecklistResponses(id, responses);
      this.connectionStatus = 'connected';
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to submit checklist for ${id}: ${err.message}`,
      );
    }
  }

  async addEvidence(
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
  ): Promise<void> {
    if (!this.isConfigured) {
      return this.fallback.addEvidence(
        scope,
        id,
        context,
        fileUri,
        caption,
        options,
      );
    }

    try {
      this.client.setOrganization(scope.organizationId);
      this.client.setActor(scope.technicianId, 'Technician', 'technician');
      const isPdf =
        options?.type === 'document' ||
        options?.mimeType === 'application/pdf' ||
        fileUri.toLowerCase().endsWith('.pdf') ||
        (caption && caption.toLowerCase().includes('.pdf')) ||
        fileUri.startsWith('data:application/pdf');
      const fileData =
        options?.fileData ||
        (fileUri.startsWith('data:') ? fileUri.split(',')[1] : undefined);
      const resolvedFileName =
        options?.fileName ||
        (isPdf ? caption || 'inspection-document.pdf' : undefined);
      await this.client.addEvidence(id, {
        context,
        fileUri,
        ...(caption ? { caption } : {}),
        type: isPdf ? 'document' : (options?.type ?? 'photo'),
        mimeType:
          options?.mimeType ?? (isPdf ? 'application/pdf' : 'image/jpeg'),
        ...(fileData ? { fileData } : {}),
        ...(resolvedFileName ? { fileName: resolvedFileName } : {}),
        ...(options?.fileSizeBytes !== undefined
          ? { fileSizeBytes: options.fileSizeBytes }
          : {}),
      });
      this.connectionStatus = 'connected';
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to add evidence for ${id}: ${err.message}`,
      );
    }
  }

  async submitSignature(
    scope: RequestScope,
    id: string,
    signerName: string,
    signerRoleOrTitle: string,
    signatureVectorSvg: string,
  ): Promise<void> {
    if (!this.isConfigured) {
      return this.fallback.submitSignature(
        scope,
        id,
        signerName,
        signerRoleOrTitle,
        signatureVectorSvg,
      );
    }

    try {
      this.client.setOrganization(scope.organizationId);
      // Authenticated technician submits the customer-signed record captured on device
      this.client.setActor(scope.technicianId, 'Technician', 'technician');
      await this.client.submitSignature(id, {
        signerName,
        signerRoleOrTitle,
        signatureVectorSvg,
      });
      this.connectionStatus = 'connected';
    } catch (err: any) {
      this.connectionStatus = 'error';
      throw new Error(
        `[HttpTechnicianService] Failed to submit signature for ${id}: ${err.message}`,
      );
    }
  }
}
