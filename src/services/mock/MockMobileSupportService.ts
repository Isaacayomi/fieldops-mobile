import type { MobileSupportService } from '../contracts/MobileSupportService';
import type {
  RequestScope,
  TechnicianService,
} from '../contracts/TechnicianService';
import type { AccountPreferences } from '../../features/notifications/model';
import { assets, customers } from './fixtures';
import {
  notifications,
  defaultPreferences,
  siteInformation,
  assetIdentification,
  serviceHistory,
  syncPreview,
} from './mobileFixtures';
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const key = (s: RequestScope) =>
  JSON.stringify([s.organizationId, s.technicianId]);
export class MockMobileSupportService implements MobileSupportService {
  private reads = new Map<string, boolean>();
  private preferences = new Map<string, AccountPreferences>();
  private completed = new Set<string>();
  private generation = 0;
  constructor(private jobs: TechnicianService) {}
  private async assigned(scope: RequestScope) {
    const items = [];
    let cursor: string | undefined;
    do {
      const page = await this.jobs.listAssignedWorkOrders(scope, cursor);
      items.push(...page.items.map((item) => item.workOrder));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    return items;
  }
  async listNotifications(scope: RequestScope) {
    const assigned = new Set((await this.assigned(scope)).map((job) => job.id));
    return clone(
      notifications
        .filter(
          (n) =>
            n.organizationId === scope.organizationId &&
            n.technicianId === scope.technicianId &&
            assigned.has(n.workOrderId),
        )
        .map((n) => ({
          ...n,
          read: this.reads.get(`${key(scope)}:${n.id}`) ?? n.read,
        })),
    );
  }
  async setNotificationRead(scope: RequestScope, id: string, read: boolean) {
    const generation = this.generation;
    if (!(await this.listNotifications(scope)).some((n) => n.id === id))
      throw new Error('Notification unavailable in this workspace.');
    if (generation !== this.generation) throw new Error('Session ended.');
    this.reads.set(`${key(scope)}:${id}`, read);
  }
  async getPreferences(scope: RequestScope) {
    return clone(this.preferences.get(key(scope)) ?? defaultPreferences);
  }
  async savePreferences(scope: RequestScope, preferences: AccountPreferences) {
    if (!['all', 'unread'].includes(preferences.notificationFilter))
      throw new Error('Invalid notification filter.');
    this.preferences.set(key(scope), clone(preferences));
  }
  async getSiteContext(scope: RequestScope, id: string) {
    const site = await this.jobs.getSite(scope, id);
    if (!site) return null;
    const jobs = (await this.assigned(scope)).filter(
      (job) => job.siteId === id,
    );
    return clone({
      site,
      customer:
        customers.find(
          (c) =>
            c.organizationId === scope.organizationId &&
            c.id === site.customerId,
        ) ?? null,
      contact: siteInformation[id]?.contact ?? null,
      operationalNotes: siteInformation[id]?.operationalNotes ?? null,
      assets: assets.filter(
        (a) => a.organizationId === scope.organizationId && a.siteId === id,
      ),
      workOrders: jobs,
    });
  }
  async getAssetContext(scope: RequestScope, id: string) {
    const asset = await this.jobs.getAsset(scope, id);
    if (!asset) return null;
    return clone({
      asset,
      site: await this.jobs.getSite(scope, asset.siteId),
      identification: assetIdentification[id] ?? null,
      serviceHistory: serviceHistory.filter(
        (h) =>
          h.organizationId === scope.organizationId &&
          h.assetId === id &&
          h.technicianId === scope.technicianId,
      ),
      workOrders: (await this.assigned(scope)).filter(
        (job) => job.assetId === id,
      ),
    });
  }
  async listSyncPreview(scope: RequestScope) {
    const assigned = new Set((await this.assigned(scope)).map((job) => job.id));
    return clone(
      syncPreview.filter(
        (op) =>
          op.organizationId === scope.organizationId &&
          op.technicianId === scope.technicianId &&
          assigned.has(op.workOrderId) &&
          !this.completed.has(`${key(scope)}:${op.id}`),
      ),
    );
  }
  async simulateSync(scope: RequestScope, id: string) {
    const generation = this.generation;
    if (!(await this.listSyncPreview(scope)).some((op) => op.id === id))
      throw new Error('Demo operation unavailable.');
    if (generation !== this.generation) throw new Error('Session ended.');
    this.completed.add(`${key(scope)}:${id}`);
  }
  async resetSyncPreview(scope: RequestScope) {
    const prefix = `${key(scope)}:`;
    for (const id of this.completed)
      if (id.startsWith(prefix)) this.completed.delete(id);
  }
  clear() {
    this.generation++;
    this.reads.clear();
    this.preferences.clear();
    this.completed.clear();
  }
}
