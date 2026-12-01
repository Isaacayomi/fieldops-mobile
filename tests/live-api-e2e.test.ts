import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MobileBackendClient } from '../src/services/api/backendClient';
import { HttpAuthService } from '../src/services/http/HttpAuthService';
import { LiveTechnicianService } from '../src/services/http/LiveTechnicianService';
import { LiveMobileSupportService } from '../src/services/http/LiveMobileSupportService';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

describe('Live FieldOps API E2E (mobile services -> http://localhost:4000)', () => {
  it('executes full auth, directory, work order lifecycle, blocker, checklist, evidence (photo+PDF), signature, notifications, and push registration', async (t) => {
    try {
      const healthRes = await fetch(`${API_URL}/health`);
      if (!healthRes.ok) {
        t.skip(`Backend at ${API_URL} not healthy (${healthRes.status})`);
        return;
      }
    } catch {
      t.skip(`Backend at ${API_URL} unreachable`);
      return;
    }

    const memStore = new Map<string, string>();
    const storage = {
      async getItem(k: string) {
        return memStore.get(k) ?? null;
      },
      async setItem(k: string, v: string) {
        memStore.set(k, v);
      },
      async removeItem(k: string) {
        memStore.delete(k);
      },
    };

    const client = new MobileBackendClient({ baseUrl: API_URL, storage });
    const auth = new HttpAuthService(client);
    const tech = new LiveTechnicianService(client);
    const support = new LiveMobileSupportService(client, tech);

    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const email = `e2e.tech.${unique}@fieldops.test`;
    const password = 'FieldOpsE2E!2026';

    // 1. Register & Sign-in
    const regSession = await auth.signUp({
      email,
      password,
      firstName: 'Ada',
      lastName: 'Lovelace',
      organizationName: `E2E Org ${unique}`,
    });
    assert.equal(regSession.memberships.length, 1);
    const orgId = regSession.activeOrganizationId!;
    const userId = regSession.user.id;
    const scope = { organizationId: orgId, technicianId: userId };

    // Verify login works with the registered credentials
    const loginSession = await auth.signIn(email, password);
    assert.equal(loginSession.activeOrganizationId, orgId);

    // 2. Seed Customer -> Site -> Asset -> WorkOrder -> Assign via live API
    const accessToken = (await storage.getItem('fieldops_mobile_access_token'))!;
    assert.ok(accessToken);

    const apiPost = async <T>(path: string, body: unknown): Promise<T> => {
      const res = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          'X-Organization-Id': orgId,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      assert.equal(
        res.ok,
        true,
        `POST ${path} failed (${res.status}): ${JSON.stringify(data)}`,
      );
      return data as T;
    };

    const { customer } = await apiPost<{ customer: { id: string } }>(
      '/customers',
      {
        name: 'Northstar Logistics',
        contactEmail: 'grace@northstar.test',
      },
    );

    const { site } = await apiPost<{ site: { id: string } }>('/sites', {
      customerId: customer.id,
      name: 'Depot Alpha',
      addressLine1: '100 Harbor Way',
      city: 'Seattle',
      stateOrProvince: 'WA',
      postalCode: '98101',
      accessNotes: 'Keybox code 4419 at Gate B',
    });

    const { asset } = await apiPost<{ asset: { id: string } }>('/assets', {
      siteId: site.id,
      name: 'Chiller Unit A1',
      assetTag: 'CHL-01',
      modelNumber: 'Trane-X400',
      serialNumber: 'SN-99481',
    });

    const { workOrder: createdWo } = await apiPost<{
      workOrder: { id: string; referenceNumber: string };
    }>('/work-orders', {
      siteId: site.id,
      assetId: asset.id,
      title: 'Inspect compressor pressure and seal valve',
      instructions: 'Check coolant lines and record reading',
      priority: 'HIGH',
    });

    await apiPost(`/work-orders/${createdWo.id}/assign`, {
      technicianId: userId,
    });

    // 3. Mobile reads: listAssignedWorkOrders, getWorkOrder, getSite, getAsset, getTechnician, getChecklist
    const page = await tech.listAssignedWorkOrders(scope);
    assert.ok(page.items.some((i) => i.workOrder.id === createdWo.id));

    const fetched = await tech.getWorkOrder(scope, createdWo.id);
    assert.equal(fetched?.workOrder.status, 'Assigned');

    const checklist = await tech.getChecklist(
      scope,
      fetched!.workOrder.checklistDefinitionId,
    );
    assert.ok(checklist && checklist.items.length >= 4);

    const techProfile = await tech.getTechnician(scope);
    assert.equal(techProfile?.name, 'Ada Lovelace');

    // 4. Mobile Support Service: Site & Asset live context
    const siteCtx = await support.getSiteContext(scope, site.id);
    assert.equal(siteCtx?.customer?.name, 'Northstar Logistics');
    assert.equal(siteCtx?.contact?.name, 'Northstar Logistics');
    assert.equal(siteCtx?.contact?.email, 'grace@northstar.test');
    assert.equal(siteCtx?.operationalNotes, 'Keybox code 4419 at Gate B');
    assert.equal(siteCtx?.assets.length, 1);

    const assetCtx = await support.getAssetContext(scope, asset.id);
    assert.equal(assetCtx?.site?.id, site.id);
    assert.equal(assetCtx?.identification?.serialNumber, 'SN-99481');

    // 5. Lifecycle transitions: Assigned -> Accepted -> En route -> On site
    assert.equal(
      (await tech.updateStatus(scope, createdWo.id, 'Accepted')).workOrder.status,
      'Accepted',
    );
    assert.equal(
      (await tech.updateStatus(scope, createdWo.id, 'En route')).workOrder.status,
      'En route',
    );
    assert.equal(
      (await tech.updateStatus(scope, createdWo.id, 'On site')).workOrder.status,
      'On site',
    );

    // 6. Blocker reporting + persistence on getWorkOrder
    const blocked = await tech.reportBlocked(
      scope,
      createdWo.id,
      'Access',
      'Gate padlock jammed; awaiting site security',
    );
    assert.equal(blocked.workOrder.blockedState?.isBlocked, true);
    assert.equal(blocked.workOrder.blockedState?.category, 'Access');

    const reloaded = await tech.getWorkOrder(scope, createdWo.id);
    assert.equal(reloaded?.workOrder.blockedState?.isBlocked, true);

    // 7. Checklist submission
    await tech.submitChecklist(scope, createdWo.id, {
      safety_clearance: { itemId: 'safety_clearance', type: 'yesNo', value: true },
      equipment_reading: {
        itemId: 'equipment_reading',
        type: 'numeric',
        value: 42.5,
      },
      inspection_notes: {
        itemId: 'inspection_notes',
        type: 'text',
        value: 'All valves sealed within spec.',
      },
    });

    // 8. Evidence upload (photo JPEG + PDF document)
    await tech.addEvidence(
      scope,
      createdWo.id,
      'Before',
      'file:///tmp/before.jpg',
      'Before valve inspection',
      { mimeType: 'image/jpeg', fileSizeBytes: 2048 },
    );
    await tech.addEvidence(
      scope,
      createdWo.id,
      'After',
      'file:///tmp/report.pdf',
      'Inspection PDF report',
      { mimeType: 'application/pdf', fileSizeBytes: 4096 },
    );

    // 9. Complete & Customer Sign-off
    assert.equal(
      (await tech.updateStatus(scope, createdWo.id, 'Work completed')).workOrder
        .status,
      'Work completed',
    );
    await tech.submitSignature(
      scope,
      createdWo.id,
      'Grace Hopper',
      'Facility Director',
      '<svg><path d="M0 0 L20 20"/></svg>',
    );
    assert.equal(
      (await tech.updateStatus(scope, createdWo.id, 'Customer confirmed'))
        .workOrder.status,
      'Customer confirmed',
    );

    // Verify listWorkOrders retains assignments after completion/confirmation
    const postConfirmList = await client.listWorkOrders(1, 20);
    const listedWo = postConfirmList.items.find((w) => w.id === createdWo.id);
    assert.ok(listedWo?.assignments && listedWo.assignments.length > 0);

    // 10. Notifications, Preferences & Push Device registration
    const notifs = await support.listNotifications(scope);
    assert.ok(notifs.some((n) => n.workOrderId === createdWo.id));
    await support.setNotificationRead(scope, notifs[0]!.id, true);
    const updatedNotifs = await support.listNotifications(scope);
    assert.equal(updatedNotifs[0]!.read, true);

    await support.savePreferences(scope, { notificationFilter: 'unread' });
    const prefs = await support.getPreferences(scope);
    assert.equal(prefs.notificationFilter, 'unread');

    await client.registerDeviceToken(`ExponentPushToken[${unique}]`, 'ios');

    // 11. Sign out
    await auth.signOut();
    assert.equal(await auth.restore(), null);
  });
});
