import assert from 'node:assert/strict';
import test from 'node:test';
import { validateResponse } from '../src/features/checklists/validation';
import {
  assets,
  sites,
  customers,
  technicians,
  workOrders,
  checklistDefinitions,
} from '../src/services/mock/fixtures';
import { MockTechnicianService } from '../src/services/mock/MockTechnicianService';

test('fixtures reference assets, sites, technicians and versioned checklists in the same tenant', () => {
  for (const site of sites)
    assert.ok(
      customers.some(
        (c) =>
          c.id === site.customerId && c.organizationId === site.organizationId,
      ),
    );
  for (const asset of assets)
    assert.ok(
      sites.some(
        (s) =>
          s.id === asset.siteId && s.organizationId === asset.organizationId,
      ),
    );
  for (const job of workOrders) {
    assert.ok(
      assets.some(
        (a) =>
          a.id === job.assetId &&
          a.siteId === job.siteId &&
          a.organizationId === job.organizationId,
      ),
    );
    assert.ok(
      technicians.some(
        (t) =>
          t.id === job.assignedTechnicianId &&
          t.organizationId === job.organizationId,
      ),
    );
    assert.ok(
      checklistDefinitions.some(
        (c) =>
          c.id === job.checklistDefinitionId &&
          c.organizationId === job.organizationId &&
          c.version > 0,
      ),
    );
  }
});

test('No and zero are valid required responses; missing and mismatched values are rejected', () => {
  assert.equal(
    validateResponse(
      { id: 'q', type: 'yesNo', label: 'Question', required: true },
      { itemId: 'q', type: 'yesNo', value: false },
    ),
    null,
  );
  const item = {
    id: 'n',
    type: 'numeric' as const,
    label: 'Reading',
    required: true,
    min: 0,
    max: 10,
  };
  assert.equal(
    validateResponse(item, { itemId: 'n', type: 'numeric', value: 0 }),
    null,
  );
  assert.ok(
    validateResponse(item, { itemId: 'n', type: 'numeric', value: null }),
  );
  assert.ok(
    validateResponse(item, { itemId: 'n', type: 'numeric', value: Infinity }),
  );
  assert.ok(
    validateResponse(item, { itemId: 'n', type: 'numeric', value: 11 }),
  );
  assert.ok(
    validateResponse(item, { itemId: 'wrong', type: 'numeric', value: 2 }),
  );
  assert.ok(validateResponse(item, { itemId: 'n', type: 'text', value: '2' }));
  assert.ok(
    validateResponse(
      { id: 't', type: 'text', label: 'Note', required: true },
      { itemId: 't', type: 'text', value: '  ' },
    ),
  );
});

test('mock list paginates, scopes assignment and tenant, and returns detached snapshots', async () => {
  const service = new MockTechnicianService();
  const scope = { organizationId: 'org-delta', technicianId: 'tech-amina' };
  const first = await service.listAssignedWorkOrders(scope);
  assert.equal(first.items.length, 2);
  assert.ok(first.nextCursor);
  const second = await service.listAssignedWorkOrders(scope, first.nextCursor);
  assert.equal(second.items.length, 2);
  assert.equal(second.nextCursor, null);
  assert.equal(
    new Set([...first.items, ...second.items].map((x) => x.workOrder.id)).size,
    4,
  );
  assert.equal(await service.getWorkOrder(scope, 'wo-1050'), null);
  assert.equal(
    (
      await service.listAssignedWorkOrders({
        ...scope,
        organizationId: 'other',
      })
    ).items.length,
    0,
  );
  const snapshot = await service.getWorkOrder(scope, 'wo-1048');
  assert.ok(snapshot);
  snapshot.workOrder.title = 'Changed by consumer';
  assert.notEqual(
    (await service.getWorkOrder(scope, 'wo-1048'))?.workOrder.title,
    snapshot.workOrder.title,
  );
});
