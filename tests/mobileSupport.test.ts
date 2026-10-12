import assert from 'node:assert/strict';
import test from 'node:test';
import { MockTechnicianService } from '../src/services/mock/MockTechnicianService';
import { MockMobileSupportService } from '../src/services/mock/MockMobileSupportService';
import { MockLocalCommands } from '../src/services/mock/MockLocalCommands';
import {
  assets,
  sites,
  technicians,
  workOrders,
} from '../src/services/mock/fixtures';
import {
  notifications,
  serviceHistory,
  syncPreview,
  siteInformation,
  assetIdentification,
} from '../src/services/mock/mobileFixtures';
import { describeDraft } from '../src/features/sync/draftSummary';
import type { RequestScope } from '../src/services/contracts/TechnicianService';
const scope = { organizationId: 'org-delta', technicianId: 'tech-amina' };
const coast = { organizationId: 'org-coast', technicianId: 'tech-amina-coast' };

test('support fixtures link to tenant-matching technicians, jobs, sites and assets', () => {
  for (const record of [...notifications, ...syncPreview]) {
    const job = workOrders.find((job) => job.id === record.workOrderId);
    assert.ok(job);
    assert.equal(job.organizationId, record.organizationId);
    assert.equal(job.assignedTechnicianId, record.technicianId);
    assert.ok(
      technicians.some(
        (t) =>
          t.id === record.technicianId &&
          t.organizationId === record.organizationId,
      ),
    );
  }
  for (const record of serviceHistory) {
    assert.ok(
      assets.some(
        (asset) =>
          asset.id === record.assetId &&
          asset.organizationId === record.organizationId,
      ),
    );
    assert.ok(
      technicians.some(
        (t) =>
          t.id === record.technicianId &&
          t.organizationId === record.organizationId,
      ),
    );
  }
  for (const id of Object.keys(siteInformation))
    assert.ok(sites.some((site) => site.id === id));
  for (const id of Object.keys(assetIdentification))
    assert.ok(assets.some((asset) => asset.id === id));
});

test('notifications and read-state writes stay scoped and reset without mutating fixtures', async () => {
  const service = new MockMobileSupportService(new MockTechnicianService());
  const first = await service.listNotifications(scope);
  assert.equal(first.length, 3);
  assert.equal((await service.listNotifications(coast)).length, 0);
  await assert.rejects(
    service.setNotificationRead(coast, 'notification-1048', true),
  );
  await service.setNotificationRead(scope, 'notification-1048', true);
  assert.equal(
    (await service.listNotifications(scope)).find(
      (n) => n.id === 'notification-1048',
    )?.read,
    true,
  );
  assert.equal(
    notifications.find((n) => n.id === 'notification-1048')?.read,
    false,
  );
  first[0]!.message = 'changed detached result';
  assert.notEqual(
    (await service.listNotifications(scope))[0]!.message,
    first[0]!.message,
  );
  service.clear();
  assert.equal(
    (await service.listNotifications(scope)).find(
      (n) => n.id === 'notification-1048',
    )?.read,
    false,
  );
});

test('site and asset contexts include all assigned pages, exclude other assignments and detach results', async () => {
  const service = new MockMobileSupportService(new MockTechnicianService());
  const site = await service.getSiteContext(scope, 'site-north');
  assert.ok(site);
  assert.equal(site.workOrders.length, 4);
  assert.equal(site.assets.length, 2);
  assert.ok(
    site.workOrders.every(
      (job) => job.assignedTechnicianId === scope.technicianId,
    ),
  );
  const pump = await service.getAssetContext(scope, 'asset-pump');
  assert.ok(pump);
  assert.equal(pump.workOrders.length, 2);
  assert.equal(pump.serviceHistory.length, 1);
  assert.equal(pump.site?.id, site.site.id);
  pump.asset.name = 'modified';
  assert.notEqual(
    (await service.getAssetContext(scope, 'asset-pump'))?.asset.name,
    'modified',
  );
  assert.equal(await service.getSiteContext(coast, 'site-north'), null);
  assert.equal(await service.getAssetContext(coast, 'asset-pump'), null);
  assert.equal(await service.getSiteContext(scope, 'missing'), null);
  assert.equal(await service.getAssetContext(scope, 'missing'), null);
  assert.equal(
    (await service.getSiteContext(scope, 'site-east'))?.workOrders.length,
    0,
  );
  assert.equal(
    (await service.getAssetContext(scope, 'asset-compressor'))?.serviceHistory
      .length,
    0,
  );
});

test('preferences are detached, workspace-scoped and session-only', async () => {
  const service = new MockMobileSupportService(new MockTechnicianService());
  const preferences = { notificationFilter: 'unread' as const };
  await service.savePreferences(scope, preferences);
  assert.equal(
    (await service.getPreferences(scope)).notificationFilter,
    'unread',
  );
  assert.equal((await service.getPreferences(coast)).notificationFilter, 'all');
  const result = await service.getPreferences(scope);
  result.notificationFilter = 'all';
  assert.equal(
    (await service.getPreferences(scope)).notificationFilter,
    'unread',
  );
  service.clear();
  assert.equal((await service.getPreferences(scope)).notificationFilter, 'all');
});

test('demo retries affect only demo queue records, preserving actual drafts and lifecycle', async () => {
  const reads = new MockTechnicianService();
  const service = new MockMobileSupportService(reads);
  const drafts = new MockLocalCommands(reads);
  await drafts.saveNote(scope, 'wo-1048', 'Retained session note');
  const before = await reads.getWorkOrder(scope, 'wo-1048');
  assert.equal((await service.listSyncPreview(scope)).length, 2);
  assert.equal((await service.listSyncPreview(coast)).length, 0);
  await assert.rejects(service.simulateSync(coast, 'preview-note'));
  await service.simulateSync(scope, 'preview-note');
  await service.simulateSync(scope, 'preview-photo');
  assert.equal((await service.listSyncPreview(scope)).length, 0);
  assert.equal(
    drafts.getDraft(scope, 'wo-1048').notes,
    'Retained session note',
  );
  assert.deepEqual(await reads.getWorkOrder(scope, 'wo-1048'), before);
  await service.resetSyncPreview(scope);
  assert.equal((await service.listSyncPreview(scope)).length, 2);
  service.clear();
  assert.equal((await service.listSyncPreview(scope)).length, 2);
});

test('sign-out invalidates in-flight read-state and simulated-sync writes', async () => {
  for (const command of ['read', 'sync'] as const) {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    class DelayedReads extends MockTechnicianService {
      override async listAssignedWorkOrders(
        scope: RequestScope,
        cursor?: string,
      ) {
        await gate;
        return super.listAssignedWorkOrders(scope, cursor);
      }
    }
    const service = new MockMobileSupportService(new DelayedReads());
    const pending =
      command === 'read'
        ? service.setNotificationRead(scope, 'notification-1048', true)
        : service.simulateSync(scope, 'preview-note');
    service.clear();
    release();
    await assert.rejects(pending, /Session ended/);
    assert.equal(
      (await service.listNotifications(scope)).find(
        (n) => n.id === 'notification-1048',
      )?.read,
      false,
    );
    assert.equal((await service.listSyncPreview(scope)).length, 2);
  }
});

test('local draft listing stays scoped and detached; summaries retain No and zero', async () => {
  const drafts = new MockLocalCommands(new MockTechnicianService());
  await drafts.saveResponses(scope, 'wo-1048', {
    leak: { itemId: 'leak', type: 'yesNo', value: false },
    pressure: { itemId: 'pressure', type: 'numeric', value: 0 },
    blank: { itemId: 'blank', type: 'text', value: '' },
  });
  const items = drafts.listDrafts(scope);
  assert.equal(items.length, 1);
  assert.equal(drafts.listDrafts(coast).length, 0);
  assert.equal(describeDraft(items[0]!.draft), '2 checklist responses');
  items[0]!.draft.notes = 'Do not mutate stored draft';
  assert.equal(drafts.getDraft(scope, 'wo-1048').notes, '');
  drafts.clear();
  assert.equal(drafts.listDrafts(scope).length, 0);
});
