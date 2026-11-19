import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockServer } from '../src/services/mock/server';
import {
  FieldOpsApiClient,
  type CreateWorkOrderDto,
  type SubmitSignatureDto,
} from '../src/services/api';

test('cross-application workflow: web dispatch creates and assigns -> mobile technician executes -> web observes updates and audit trail', async () => {
  // 1. Boot up dev mock HTTP server on an ephemeral port
  const { listen, close } = createMockServer();
  const port = await listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 2. Setup Dispatcher Web Client
    const webClient = new FieldOpsApiClient({
      baseUrl,
      organizationId: 'org-delta',
      actorId: 'user-chidi',
      actorName: 'Chidi Okafor',
      actorRole: 'dispatcher',
    });

    // 3. Setup Technician Mobile Client
    const mobileClient = new FieldOpsApiClient({
      baseUrl,
      organizationId: 'org-delta',
      actorId: 'user-amina',
      actorName: 'Amina Bello',
      actorRole: 'technician',
    });

    // Verify health
    const health = await webClient.checkHealth();
    assert.equal(health.status, 'ok');

    // 4. Dispatcher creates and assigns a work order
    const createDto: CreateWorkOrderDto = {
      reference: 'WO-3001',
      title: 'Emergency Generator Coolant Overhaul',
      instructions:
        'Flush coolant loop and inspect pressure valve seals before restart.',
      priority: 'high',
      customerId: 'cust-dangote',
      siteId: 'site-apapa',
      assetId: 'asset-gen-1',
      assignedTechnicianId: 'tech-amina',
      checklistTemplateId: 'tpl-gen-maint',
      dueAt: '2026-10-12T17:00:00Z',
    };

    const createdWo = await webClient.createWorkOrder(createDto);
    assert.equal(createdWo.reference, 'WO-3001');
    assert.equal(createdWo.status, 'Assigned');
    assert.equal(createdWo.assignedTechnicianId, 'tech-amina');

    // 5. Technician checks assigned work orders on mobile
    const technicianJobs = await mobileClient.listWorkOrders({
      assignedTechnicianId: 'tech-amina',
    });
    const foundJob = technicianJobs.find((j) => j.id === createdWo.id);
    assert.ok(
      foundJob,
      'Technician mobile app must see newly assigned work order',
    );
    assert.equal(foundJob.reference, 'WO-3001');
    assert.equal(foundJob.status, 'Assigned');

    // 6. Mobile lifecycle progression: Assigned -> Accepted -> En route -> On site
    await mobileClient.updateWorkOrderStatus(createdWo.id, {
      status: 'Accepted',
    });
    await mobileClient.updateWorkOrderStatus(createdWo.id, {
      status: 'En route',
    });
    const onSiteWo = await mobileClient.updateWorkOrderStatus(createdWo.id, {
      status: 'On site',
    });
    assert.equal(onSiteWo.status, 'On site');

    // 7. Technician reports operational block: Site access issue
    const blockedWo = await mobileClient.reportBlocked(createdWo.id, {
      category: 'Access',
      notes: 'Main gate badge reader offline; waiting for security escort.',
    });
    assert.equal(blockedWo.blockedState?.isBlocked, true);
    assert.equal(blockedWo.blockedState?.category, 'Access');

    // Web dashboard sees the block immediately
    const webInspectedBlocked = await webClient.getWorkOrder(createdWo.id);
    assert.equal(webInspectedBlocked.blockedState?.isBlocked, true);
    assert.match(
      webInspectedBlocked.blockedState?.notes ?? '',
      /Main gate badge/,
    );

    // Block resolution: Technician cannot clear block (PRD Section 3.4/4.1); Dispatcher clears it
    await assert.rejects(
      async () => mobileClient.clearBlocked(createdWo.id),
      /Forbidden: Only dispatchers and managers may clear operational blocks/,
    );

    const clearedWo = await webClient.clearBlocked(createdWo.id);
    assert.equal(clearedWo.blockedState?.isBlocked, false);

    // 8. Technician adds photo evidence (Before and After)
    const photoBefore = await mobileClient.addEvidence(createdWo.id, {
      context: 'Before',
      fileUri: 'file:///tmp/cache/camera_001.jpg',
      caption: 'Initial coolant reservoir condition',
    });
    assert.equal(photoBefore.context, 'Before');

    // 9. Technician submits checklist answers
    await mobileClient.submitChecklistResponses(createdWo.id, {
      'chk-1': { itemId: 'chk-1', type: 'yesNo', value: true },
      'chk-2': { itemId: 'chk-2', type: 'numeric', value: 42 },
      'chk-3': {
        itemId: 'chk-3',
        type: 'text',
        value: 'System operating within normal parameters.',
      },
    });

    const checklistOnMobile = await mobileClient.getChecklistResponses(
      createdWo.id,
    );
    assert.equal(checklistOnMobile['chk-1']?.value, true);
    assert.equal(checklistOnMobile['chk-2']?.value, 42);

    // 10. Technician marks work completed
    const completedWo = await mobileClient.updateWorkOrderStatus(createdWo.id, {
      status: 'Work completed',
    });
    assert.equal(completedWo.status, 'Work completed');
    assert.ok(completedWo.completedAt);

    // 11. Customer signs on technician mobile device
    const sigDto: SubmitSignatureDto = {
      signerName: 'Alhaji Musa Dangote',
      signerRoleOrTitle: 'Plant Operations Supervisor',
      signatureVectorSvg:
        '<svg viewBox="0 0 400 150"><path d="M 10 80 Q 50 10 90 80 T 170 80" stroke="#000" /></svg>',
    };
    const signatureRecord = await mobileClient.submitSignature(
      createdWo.id,
      sigDto,
    );
    assert.equal(signatureRecord.signerName, 'Alhaji Musa Dangote');

    // Customer sign-off legitimately advances the work order status to Customer confirmed on server
    const jobOnMobile = await mobileClient.getWorkOrder(createdWo.id);
    assert.equal(jobOnMobile.status, 'Customer confirmed');

    // Technician CANNOT transition directly to Customer confirmed via PATCH /status (HTTP 403)
    await assert.rejects(
      async () =>
        mobileClient.updateWorkOrderStatus(createdWo.id, {
          status: 'Customer confirmed',
        }),
      /Forbidden: Technicians are not permitted to transition work orders to Customer confirmed/,
    );

    // Technician CANNOT close the work order (HTTP 403)
    await assert.rejects(
      async () =>
        mobileClient.updateWorkOrderStatus(createdWo.id, {
          status: 'Closed',
        }),
      /Forbidden: Only operations managers and owners may close a work order/,
    );

    // Customer confirms via customer sign-off surface on mobile device (PRD Section 10.1 / Workflow 6)
    const customerClient = new FieldOpsApiClient({
      baseUrl,
      organizationId: 'org-delta',
      actorId: 'user-customer-rep',
      actorName: 'Alhaji Musa Dangote',
      actorRole: 'customer' as any,
    });
    const confirmedWo = await customerClient.updateWorkOrderStatus(
      createdWo.id,
      {
        status: 'Customer confirmed',
      },
    );
    assert.equal(confirmedWo.status, 'Customer confirmed');

    // 12. Web Manager/Dispatcher verifies all final data and complete audit trail
    const finalWoOnWeb = await webClient.getWorkOrder(createdWo.id);
    assert.equal(finalWoOnWeb.status, 'Customer confirmed');

    const signatureOnWeb = await webClient.getSignature(createdWo.id);
    assert.ok(signatureOnWeb);
    assert.equal(signatureOnWeb.signerName, 'Alhaji Musa Dangote');
    assert.equal(
      signatureOnWeb.signerRoleOrTitle,
      'Plant Operations Supervisor',
    );

    const evidenceOnWeb = await webClient.getEvidence(createdWo.id);
    assert.equal(evidenceOnWeb.length, 1);
    assert.equal(
      evidenceOnWeb[0]?.caption,
      'Initial coolant reservoir condition',
    );

    const auditTrail = await webClient.getAuditEvents(createdWo.id);
    assert.ok(
      auditTrail.length >= 7,
      'Audit trail must record every lifecycle event',
    );

    const actions = auditTrail.map((ev) => ev.action);
    assert.ok(actions.includes('work_order_created'));
    assert.ok(actions.includes('work_order_assigned'));
    assert.ok(actions.includes('status_changed'));
    assert.ok(actions.includes('blocked_flag_set'));
    assert.ok(actions.includes('blocked_flag_cleared'));
    assert.ok(actions.includes('evidence_added'));
    assert.ok(actions.includes('checklist_submitted'));
    assert.ok(actions.includes('signature_captured'));
  } finally {
    await close();
  }
});
