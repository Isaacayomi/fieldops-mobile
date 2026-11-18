import assert from 'node:assert/strict';
import test from 'node:test';
import { readdir } from 'node:fs/promises';
// Exercise the installed router's real payload conversion: screen is stripped here.
import { getPayloadFromStateRoute } from 'expo-router/build/global-state/stateUtils';
import { resolveHref } from 'expo-router/build/link/href';
import {
  executionHref,
  resolveExecutionTask,
} from '../src/features/work-orders/navigation';
import { MockTechnicianService } from '../src/services/mock/MockTechnicianService';
import { MockLocalCommands } from '../src/services/mock/MockLocalCommands';
import { validateResponse } from '../src/features/checklists/validation';
const scope = { organizationId: 'org-delta', technicianId: 'tech-amina' };

test('execution destinations survive Router conversion while the old reserved screen parameter does not', () => {
  const broken = getPayloadFromStateRoute({
    name: 'jobs/[id]/[screen]',
    params: { id: 'wo-1048', screen: 'completion' },
  });
  assert.equal(broken.params.screen, undefined);
  for (const task of [
    'checklist',
    'evidence',
    'completion',
    'en-route',
  ] as const) {
    const href = executionHref('wo-1048', task);
    assert.equal(resolveHref(href), `/jobs/wo-1048/${task}`);
    const payload = getPayloadFromStateRoute({
      name: 'jobs/[id]/[task]',
      params: href.params,
    });
    assert.equal(payload.params.id, 'wo-1048');
    assert.equal(resolveExecutionTask(payload.params.task), task);
    const nested = getPayloadFromStateRoute({
      name: '(workspace)',
      state: { routes: [{ name: 'jobs/[id]/[task]', params: href.params }] },
    });
    assert.equal(nested.params.params.id, 'wo-1048');
    assert.equal(resolveExecutionTask(nested.params.params.task), task);
  }
});

test('unknown and malformed execution task parameters are rejected', () => {
  for (const task of [
    undefined,
    null,
    '',
    'unknown',
    ['completion'],
    { task: 'completion' },
  ])
    assert.equal(resolveExecutionTask(task), null);
});

test('selected job context and retained drafts agree across completion, checklist and evidence routes', async () => {
  const reads = new MockTechnicianService();
  const drafts = new MockLocalCommands(reads);
  await drafts.saveResponses(scope, 'wo-1048', {
    'pump-leak': { itemId: 'pump-leak', type: 'yesNo', value: false },
    'pump-pressure': { itemId: 'pump-pressure', type: 'numeric', value: 0 },
  });
  await drafts.saveNote(scope, 'wo-1048', 'Inspection note for pump P-07.');
  await drafts.addEvidence(scope, 'wo-1048', {
    context: 'Before',
    uri: 'file:///mock-pump-photo.jpg',
  });
  await drafts.saveSignature(scope, 'wo-1048', ['M 0 0 L 10 10']);
  for (const task of ['completion', 'checklist', 'evidence'] as const) {
    const payload = getPayloadFromStateRoute({
      name: 'jobs/[id]/[task]',
      params: executionHref('wo-1048', task).params,
    });
    const id = payload.params.id as string;
    const job = await reads.getWorkOrder(scope, id);
    assert.ok(job);
    assert.equal(job.workOrder.reference, 'WO-1048');
    assert.equal(job.workOrder.status, 'Assigned');
    const checklist = await reads.getChecklist(
      scope,
      job.workOrder.checklistDefinitionId,
    );
    assert.ok(checklist);
    const draft = drafts.getDraft(scope, id);
    const required = checklist.items.filter((item) => item.required);
    assert.equal(required.length, 2);
    assert.ok(
      required.every(
        (item) => !validateResponse(item, draft.responses[item.id]),
      ),
    );
    assert.equal(draft.evidence.length, 1);
    assert.equal(draft.notes, 'Inspection note for pump P-07.');
    assert.equal(draft.signature.length, 1);
    assert.equal(
      (await reads.getSite(scope, job.workOrder.siteId))?.id,
      'site-north',
    );
    assert.equal(
      (await reads.getAsset(scope, job.workOrder.assetId!))?.id,
      'asset-pump',
    );
  }
  assert.equal(drafts.getDraft(scope, 'wo-1049').evidence.length, 0);
  assert.equal(
    await reads.getWorkOrder(
      { organizationId: 'org-coast', technicianId: 'tech-amina-coast' },
      'wo-1048',
    ),
    null,
  );
});

test('site and asset links preserve their IDs through the same Router conversion', async () => {
  const reads = new MockTechnicianService();
  const site = {
    pathname: '/sites/[id]' as const,
    params: { id: 'site-north' },
  };
  const asset = {
    pathname: '/assets/[id]' as const,
    params: { id: 'asset-pump' },
  };
  assert.equal(resolveHref(site), '/sites/site-north');
  assert.equal(resolveHref(asset), '/assets/asset-pump');
  const siteParams = getPayloadFromStateRoute({
    name: 'sites/[id]',
    params: site.params,
  }).params;
  const assetParams = getPayloadFromStateRoute({
    name: 'assets/[id]',
    params: asset.params,
  }).params;
  assert.equal((await reads.getSite(scope, siteParams.id))?.id, 'site-north');
  assert.equal(
    (await reads.getAsset(scope, assetParams.id))?.siteId,
    'site-north',
  );
});

test('application dynamic route names avoid reserved navigation parameters', async () => {
  const paths = await readdir(new URL('../src/app/', import.meta.url), {
    recursive: true,
  });
  assert.deepEqual(
    paths.filter((path) => /\[(screen|params|initial|state)\]/.test(path)),
    [],
  );
});
