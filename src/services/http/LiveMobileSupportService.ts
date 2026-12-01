import type { MobileSupportService } from '../contracts/MobileSupportService';
import type {
  RequestScope,
  TechnicianService,
} from '../contracts/TechnicianService';
import type {
  AccountPreferences,
  FieldNotification,
} from '../../features/notifications/model';
import type {
  AssetContext,
  ServiceRecord,
  SiteContext,
} from '../../features/facilities/model';
import type { SyncPreviewOperation } from '../../features/sync/model';
import type { WorkOrder } from '../../features/work-orders/model';
import {
  defaultTokenStorage,
  type MobileBackendClient,
} from '../api/backendClient';

const DEFAULT_PREFERENCES: AccountPreferences = { notificationFilter: 'all' };

const scopeKey = (scope: RequestScope) =>
  `${scope.organizationId}:${scope.technicianId}`;

export class LiveMobileSupportService implements MobileSupportService {
  private readonly readMaps = new Map<string, Record<string, boolean>>();
  private readonly prefMaps = new Map<string, AccountPreferences>();

  constructor(
    private readonly client: MobileBackendClient,
    private readonly jobs: TechnicianService,
  ) {}

  private async listAllAssigned(
    scope: RequestScope,
  ): Promise<readonly WorkOrder[]> {
    const items: WorkOrder[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.jobs.listAssignedWorkOrders(scope, cursor);
      items.push(...page.items.map((item) => item.workOrder));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    return items;
  }

  private async getReadMap(
    scope: RequestScope,
  ): Promise<Record<string, boolean>> {
    const k = scopeKey(scope);
    const cached = this.readMaps.get(k);
    if (cached) return cached;
    try {
      const raw = await defaultTokenStorage.getItem(
        `fieldops_mobile_notif_reads:${k}`,
      );
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, boolean>;
        this.readMaps.set(k, parsed);
        return parsed;
      }
    } catch {
      // Ignore storage parse error
    }
    return {};
  }

  async listNotifications(
    scope: RequestScope,
  ): Promise<readonly FieldNotification[]> {
    await this.client.setOrganizationId(scope.organizationId);
    const [workOrders, readMap] = await Promise.all([
      this.listAllAssigned(scope),
      this.getReadMap(scope),
    ]);

    return workOrders.map((wo) => {
      const id = `wo-${wo.id}-${wo.status}`;
      const statusLabel =
        wo.status === 'Assigned'
          ? 'New work order assigned'
          : wo.status === 'Work completed'
            ? 'Work completed — awaiting confirmation'
            : `Work order ${wo.status.toLowerCase()}`;

      return {
        id,
        organizationId: scope.organizationId,
        technicianId: scope.technicianId,
        workOrderId: wo.id,
        title: `${wo.reference} · ${statusLabel}`,
        message: wo.title,
        read: readMap[id] ?? wo.status === 'Closed',
        createdAt: wo.updatedAt,
        updatedAt: wo.updatedAt,
      };
    });
  }

  async setNotificationRead(
    scope: RequestScope,
    id: string,
    read: boolean,
  ): Promise<void> {
    const current = await this.getReadMap(scope);
    const next = { ...current, [id]: read };
    const k = scopeKey(scope);
    this.readMaps.set(k, next);
    await defaultTokenStorage.setItem(
      `fieldops_mobile_notif_reads:${k}`,
      JSON.stringify(next),
    );
  }

  async getPreferences(scope: RequestScope): Promise<AccountPreferences> {
    const k = scopeKey(scope);
    const cached = this.prefMaps.get(k);
    if (cached) return cached;
    try {
      const raw = await defaultTokenStorage.getItem(
        `fieldops_mobile_prefs:${k}`,
      );
      if (raw) {
        const parsed = JSON.parse(raw) as AccountPreferences;
        this.prefMaps.set(k, parsed);
        return parsed;
      }
    } catch {
      // Ignore storage parse error
    }
    return { ...DEFAULT_PREFERENCES };
  }

  async savePreferences(
    scope: RequestScope,
    preferences: AccountPreferences,
  ): Promise<void> {
    if (!['all', 'unread'].includes(preferences.notificationFilter)) {
      throw new Error('Invalid notification filter.');
    }
    const k = scopeKey(scope);
    this.prefMaps.set(k, { ...preferences });
    await defaultTokenStorage.setItem(
      `fieldops_mobile_prefs:${k}`,
      JSON.stringify(preferences),
    );
  }

  async getSiteContext(
    scope: RequestScope,
    id: string,
  ): Promise<SiteContext | null> {
    await this.client.setOrganizationId(scope.organizationId);
    let backendSite;
    try {
      const res = await this.client.getSite(id);
      backendSite = res.site;
    } catch {
      return null;
    }

    const [customerResult, assetsResult, assignedWorkOrders] = await Promise.all([
      this.client.getCustomer(backendSite.customerId).catch(() => null),
      this.client.listAssets(id, 1, 50).catch(() => ({ items: [] })),
      this.listAllAssigned(scope),
    ]);

    const site = {
      id: backendSite.id,
      organizationId: backendSite.organizationId,
      customerId: backendSite.customerId,
      name: backendSite.name,
      address: [
        backendSite.addressLine1,
        backendSite.addressLine2,
        backendSite.city,
        backendSite.stateOrProvince,
        backendSite.postalCode,
      ]
        .filter(Boolean)
        .join(', '),
      createdAt: backendSite.createdAt,
      updatedAt: backendSite.updatedAt,
    };

    const backendCustomer = customerResult?.customer ?? null;
    const customer = backendCustomer
      ? {
          id: backendCustomer.id,
          organizationId: backendCustomer.organizationId,
          name: backendCustomer.name,
          createdAt: backendCustomer.createdAt,
          updatedAt: backendCustomer.updatedAt,
        }
      : null;

    const contact =
      backendCustomer &&
      (backendCustomer.contactName || backendCustomer.contactEmail)
        ? {
            name: backendCustomer.contactName ?? backendCustomer.name,
            role: 'Site Contact',
            email:
              backendCustomer.contactEmail ??
              backendCustomer.contactPhone ??
              'Not provided',
          }
        : null;

    const assets = assetsResult.items.map((a) => ({
      id: a.id,
      organizationId: a.organizationId,
      siteId: a.siteId,
      name: a.name,
      reference: a.assetTag ?? a.id.slice(0, 8).toUpperCase(),
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    }));

    return {
      site,
      customer,
      contact,
      operationalNotes: backendSite.accessNotes ?? null,
      assets,
      workOrders: assignedWorkOrders.filter((job) => job.siteId === id),
    };
  }

  async getAssetContext(
    scope: RequestScope,
    id: string,
  ): Promise<AssetContext | null> {
    await this.client.setOrganizationId(scope.organizationId);
    let backendAsset;
    try {
      const res = await this.client.getAsset(id);
      backendAsset = res.asset;
    } catch {
      return null;
    }

    const [site, assignedWorkOrders] = await Promise.all([
      this.jobs.getSite(scope, backendAsset.siteId),
      this.listAllAssigned(scope),
    ]);

    const asset = {
      id: backendAsset.id,
      organizationId: backendAsset.organizationId,
      siteId: backendAsset.siteId,
      name: backendAsset.name,
      reference: backendAsset.assetTag ?? backendAsset.id.slice(0, 8).toUpperCase(),
      createdAt: backendAsset.createdAt,
      updatedAt: backendAsset.updatedAt,
    };

    const workOrders = assignedWorkOrders.filter((job) => job.assetId === id);

    const identification =
      backendAsset.modelNumber || backendAsset.serialNumber
        ? {
            manufacturer: 'Field Asset',
            model: backendAsset.modelNumber ?? 'Standard',
            serialNumber: backendAsset.serialNumber ?? 'Unrecorded',
          }
        : null;

    const serviceHistory: ServiceRecord[] = workOrders
      .filter(
        (wo) =>
          wo.status === 'Work completed' ||
          wo.status === 'Customer confirmed' ||
          wo.status === 'Closed',
      )
      .map((wo) => ({
        id: `srv-${wo.id}`,
        organizationId: wo.organizationId,
        assetId: id,
        technicianId: wo.assignedTechnicianId,
        servicedAt: wo.updatedAt,
        summary: `${wo.reference} · ${wo.title} (${wo.status})`,
        createdAt: wo.createdAt,
        updatedAt: wo.updatedAt,
      }));

    return {
      asset,
      site,
      identification,
      serviceHistory,
      workOrders,
    };
  }

  async listSyncPreview(): Promise<readonly SyncPreviewOperation[]> {
    return [];
  }

  async simulateSync(): Promise<void> {
    // Live mode executes commands directly; no simulated queue items.
  }

  async resetSyncPreview(): Promise<void> {
    // Live mode executes commands directly.
  }

  clear(): void {
    this.readMaps.clear();
    this.prefMaps.clear();
  }
}
