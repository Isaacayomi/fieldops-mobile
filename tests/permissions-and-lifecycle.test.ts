import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockServer } from '../src/services/mock/server';
import {
  FieldOpsApiClient,
  parseSignaturePaths,
  type CreateWorkOrderDto,
  type SubmitSignatureDto,
} from '../src/services/api';
import { HttpTechnicianService } from '../src/services/http/HttpTechnicianService';

test('permissions, lifecycle invariants, customer sign-off integrity, and version locking', async (t) => {
  const { listen, close, store } = createMockServer();
  const port = await listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${port}`;

  const dispatcherClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'user-chidi',
    actorName: 'Chidi Okafor',
    actorRole: 'dispatcher',
  });

  const managerClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'user-manager',
    actorName: 'Marcus Manager',
    actorRole: 'manager',
  });

  const ownerClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'user-owner',
    actorName: 'Olivia Owner',
    actorRole: 'owner',
  });

  const customerClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'user-customer-rep',
    actorName: 'Adeleke Ojo',
    actorRole: 'customer' as any,
  });

  // Technician 1 (Amina Bello, tech-amina)
  const aminaClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'user-amina',
    actorName: 'Amina Bello',
    actorRole: 'technician',
  });

  // Technician 2 (Chinedu, tech-2)
  const chineduClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'tech-2',
    actorName: 'Chinedu Tech',
    actorRole: 'technician',
  });

  // Unknown / Unauthenticated Role Client
  const unknownRoleClient = new FieldOpsApiClient({
    baseUrl,
    organizationId: 'org-delta',
    actorId: 'user-unknown',
    actorName: 'Unknown Visitor',
    actorRole: 'unknown' as any,
  });

  try {
    // --- 1. Checklist Template Version Locking at Dispatch ---
    await t.test(
      'checklist template version locks at dispatch, not draft creation',
      async () => {
        // Step A: Create a draft work order (unassigned) with tpl-gen-maint (version 1)
        const draftDto: CreateWorkOrderDto = {
          title: 'Draft Generator Inspection',
          instructions: 'Check oil level',
          priority: 'medium',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          checklistTemplateId: 'check-pump-v1',
        };
        const draftWo = await dispatcherClient.createWorkOrder(draftDto);
        assert.equal(draftWo.status, 'Draft');
        assert.equal(
          draftWo.checklistVersion,
          undefined,
          'Draft work order must not prematurely lock a checklist version',
        );

        // Step B: Update template check-pump-v1 in the builder to version 2
        store.updateChecklistTemplate('check-pump-v1', { version: 2 });

        // Step C: Dispatch the draft work order to tech-amina
        const dispatchedWo = await dispatcherClient.assignWorkOrder(
          draftWo.id,
          {
            technicianId: 'tech-amina',
          },
        );
        assert.equal(dispatchedWo.status, 'Assigned');
        assert.equal(
          dispatchedWo.checklistVersion,
          2,
          'At dispatch, work order must lock to the active template version (version 2)',
        );

        // Step D: Template gets edited again to version 3
        store.updateChecklistTemplate('check-pump-v1', { version: 3 });

        // Step E: Verify the dispatched work order retains its locked version 2
        const fetchedDispatched = await dispatcherClient.getWorkOrder(
          draftWo.id,
        );
        assert.equal(
          fetchedDispatched.checklistVersion,
          2,
          'Dispatched work order must retain its locked version 2 despite subsequent template edits',
        );
      },
    );

    await t.test(
      'dispatch with missing checklist template fails atomically without mutating work order',
      async () => {
        // Step A: Create a draft work order with a nonexistent checklist template
        const draftDto: CreateWorkOrderDto = {
          title: 'Draft with Missing Template',
          instructions: 'Check non-existent template handling',
          priority: 'medium',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          checklistTemplateId: 'non-existent-template-999',
        };
        const draftWo = await dispatcherClient.createWorkOrder(draftDto);
        assert.equal(draftWo.status, 'Draft');
        assert.equal(draftWo.assignedTechnicianId, null);
        assert.equal(draftWo.checklistVersion, undefined);

        const initialAudits = await dispatcherClient.getAuditEvents(draftWo.id);
        const initialAuditCount = initialAudits.length;

        // Step B: Send real HTTP assignment request to development mock HTTP server
        const httpResponse = await fetch(
          `${baseUrl}/api/v1/work-orders/${draftWo.id}/assign`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-organization-id': 'org-delta',
              'x-actor-id': 'user-chidi',
              'x-actor-name': 'Chidi Okafor',
              'x-actor-role': 'dispatcher',
            },
            body: JSON.stringify({ technicianId: 'tech-amina' }),
          },
        );

        // Assert HTTP status is exactly 400 Bad Request
        assert.equal(
          httpResponse.status,
          400,
          'Server must respond with HTTP 400 Bad Request',
        );

        // Assert response payload contains exact expected client error message
        const responseJson = (await httpResponse.json()) as { error?: string };
        assert.deepEqual(responseJson, {
          error:
            "Referenced checklist template 'non-existent-template-999' not found. Cannot lock version at dispatch.",
        });

        // Also verify FieldOpsApiClient wrapper surfaces the exact same rejection
        await assert.rejects(
          async () =>
            dispatcherClient.assignWorkOrder(draftWo.id, {
              technicianId: 'tech-amina',
            }),
          /Referenced checklist template 'non-existent-template-999' not found\. Cannot lock version at dispatch\./,
        );

        // Step C: Verify the work order remains 100% unchanged (atomic rollback/no mutation)
        const postFailedDispatchWo = await dispatcherClient.getWorkOrder(
          draftWo.id,
        );
        assert.equal(
          postFailedDispatchWo.status,
          'Draft',
          'Status must remain Draft',
        );
        assert.equal(
          postFailedDispatchWo.assignedTechnicianId,
          null,
          'Assignee must remain null',
        );
        assert.equal(
          postFailedDispatchWo.checklistVersion,
          undefined,
          'Checklist version must not be fabricated',
        );

        // Step D: Verify no assignment audit event was appended
        const postFailedAudits = await dispatcherClient.getAuditEvents(
          draftWo.id,
        );
        assert.equal(
          postFailedAudits.length,
          initialAuditCount,
          'Audit trail must not record a failed assignment',
        );

        // Step E: Direct creation with assignment and missing template must also reject atomically
        await assert.rejects(
          async () =>
            dispatcherClient.createWorkOrder({
              title: 'Dispatched with Missing Template',
              instructions: 'Immediate dispatch with missing template',
              priority: 'high',
              customerId: 'cust-dangote',
              siteId: 'site-apapa',
              assetId: 'asset-gen-1',
              assignedTechnicianId: 'tech-amina',
              checklistTemplateId: 'non-existent-template-888',
            }),
          /Referenced checklist template 'non-existent-template-888' not found\. Cannot lock version at dispatch\./,
        );
      },
    );

    // --- 2. Technician Scoping & Visibility ---
    await t.test(
      'technician can only list and access assigned work orders',
      async () => {
        // Create job assigned to tech-amina
        const aminaJob = await dispatcherClient.createWorkOrder({
          title: 'Amina Job',
          instructions: 'Work for Amina',
          priority: 'high',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-amina',
          checklistTemplateId: 'check-pump-v1',
        });

        // Create job assigned to tech-2 (Chinedu)
        const chineduJob = await dispatcherClient.createWorkOrder({
          title: 'Chinedu Job',
          instructions: 'Work for Chinedu',
          priority: 'medium',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-2',
          checklistTemplateId: 'check-pump-v1',
        });

        // Amina lists work orders: must ONLY see her assigned job(s), never Chinedu's or Drafts
        const aminaList = await aminaClient.listWorkOrders();
        assert.ok(aminaList.some((w) => w.id === aminaJob.id));
        assert.ok(
          !aminaList.some((w) => w.id === chineduJob.id),
          "Technician must not see another technician's work order in list",
        );
        assert.ok(
          !aminaList.some((w) => w.status === 'Draft'),
          'Technician must never see Draft work orders',
        );

        // Chinedu lists work orders: must ONLY see his assigned job(s), never Amina's
        const chineduList = await chineduClient.listWorkOrders();
        assert.ok(chineduList.some((w) => w.id === chineduJob.id));
        assert.ok(
          !chineduList.some((w) => w.id === aminaJob.id),
          "Technician must not see another technician's work order in list",
        );

        // Amina directly accesses her own job: succeeds
        const aminaOwnJob = await aminaClient.getWorkOrder(aminaJob.id);
        assert.equal(aminaOwnJob.id, aminaJob.id);

        // Amina attempts to directly access Chinedu's job: rejected with 403 or 404
        await assert.rejects(
          async () => aminaClient.getWorkOrder(chineduJob.id),
          /(Forbidden|404|not found)/i,
          "Technician must not access another technician's work order by ID",
        );

        // Amina attempts to access Chinedu's checklist / evidence / audit resources: rejected
        await assert.rejects(
          async () => aminaClient.getChecklistResponses(chineduJob.id),
          /(Forbidden|403)/i,
        );
        await assert.rejects(
          async () => aminaClient.getEvidence(chineduJob.id),
          /(Forbidden|403)/i,
        );
        await assert.rejects(
          async () => aminaClient.getAuditEvents(chineduJob.id),
          /(Forbidden|403)/i,
        );
      },
    );

    // --- 3. Unauthorized Actions by Technicians ---
    await t.test('technicians cannot perform office operations', async () => {
      const job = await dispatcherClient.createWorkOrder({
        title: 'Office Governance Test Job',
        instructions: 'Test permissions',
        priority: 'medium',
        customerId: 'cust-dangote',
        siteId: 'site-apapa',
        assetId: 'asset-gen-1',
        assignedTechnicianId: 'tech-amina',
        checklistTemplateId: 'check-pump-v1',
      });

      // 1. Technician cannot create work orders
      await assert.rejects(
        async () =>
          aminaClient.createWorkOrder({
            title: 'Rogue Job',
            instructions: 'None',
            priority: 'low',
            customerId: 'cust-dangote',
            siteId: 'site-apapa',
            assetId: 'asset-gen-1',
          }),
        /Forbidden: Technicians are not permitted to create work orders/,
      );

      // 2. Technician cannot assign or reassign work orders
      await assert.rejects(
        async () =>
          aminaClient.assignWorkOrder(job.id, { technicianId: 'tech-2' }),
        /Forbidden: Technicians are not permitted to assign or reassign work orders/,
      );

      // 3. Technician reports block
      await aminaClient.reportBlocked(job.id, {
        category: 'Parts',
        notes: 'Missing gaskets',
      });

      // 4. Technician cannot clear block
      await assert.rejects(
        async () => aminaClient.clearBlocked(job.id),
        /Forbidden: Only dispatchers and managers may clear operational blocks/,
      );

      // 5. Technician cannot cancel work order
      await assert.rejects(
        async () =>
          aminaClient.cancelWorkOrder(job.id, {
            cancellationReason: 'Tech does not want to do it',
          }),
        /Forbidden: Technicians are not permitted to cancel work orders/,
      );

      // 6. Technician cannot directly close a work order
      await assert.rejects(
        async () =>
          aminaClient.updateWorkOrderStatus(job.id, { status: 'Closed' }),
        /Forbidden/,
      );

      // Clear block via authorized dispatcher
      await dispatcherClient.clearBlocked(job.id);
    });

    await t.test(
      'unknown and unauthorized roles cannot assign, reassign, clear blocks, cancel, or close work orders',
      async () => {
        const job = await dispatcherClient.createWorkOrder({
          title: 'Unknown Role RBAC Verification Job',
          instructions:
            'Ensure unknown roles are strictly rejected by the server',
          priority: 'high',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-amina',
          checklistTemplateId: 'check-pump-v1',
        });

        // 1. Unknown role cannot create work orders
        await assert.rejects(
          async () =>
            unknownRoleClient.createWorkOrder({
              title: 'Unauthorized Created Job',
              instructions: 'Should fail',
              priority: 'low',
              customerId: 'cust-dangote',
              siteId: 'site-apapa',
              assetId: 'asset-gen-1',
            }),
          /Forbidden: Insufficient permissions to create work orders/,
        );

        // 2. Unknown role cannot assign or reassign work orders
        await assert.rejects(
          async () =>
            unknownRoleClient.assignWorkOrder(job.id, {
              technicianId: 'tech-2',
            }),
          /Forbidden: Insufficient permissions to assign or reassign work orders/,
        );

        // Put job in blocked state via authorized dispatcher
        await dispatcherClient.reportBlocked(job.id, {
          category: 'Access',
          notes: 'Site locked',
        });

        // 3. Unknown role cannot clear operational blocks
        await assert.rejects(
          async () => unknownRoleClient.clearBlocked(job.id),
          /Forbidden: Only dispatchers and managers may clear operational blocks/,
        );

        // Clear block via dispatcher
        await dispatcherClient.clearBlocked(job.id);

        // 4. Unknown role cannot cancel work order
        await assert.rejects(
          async () =>
            unknownRoleClient.cancelWorkOrder(job.id, {
              cancellationReason: 'Malicious cancellation',
            }),
          /Forbidden: Insufficient permissions to cancel work orders/,
        );

        // 5. Unknown role cannot transition directly to Customer confirmed
        await assert.rejects(
          async () =>
            unknownRoleClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Forbidden: Insufficient permissions to transition work orders to Customer confirmed/,
        );

        // 6. Unknown role cannot close work order
        await assert.rejects(
          async () =>
            unknownRoleClient.updateWorkOrderStatus(job.id, {
              status: 'Closed',
            }),
          /Forbidden: Only operations managers and owners may close a work order/,
        );
      },
    );

    // --- 4. Customer Sign-off Integrity & Permission Enforcement ---
    await t.test(
      'customer sign-off integrity: technician restricted from Customer confirmed & Closed, valid signature required',
      async () => {
        const job = await dispatcherClient.createWorkOrder({
          title: 'Sign-off Integrity Test Job',
          instructions: 'Test signature requirements',
          priority: 'urgent',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-amina',
          checklistTemplateId: 'check-pump-v1',
        });

        // 1. Technician transitions assigned job to Work completed
        await aminaClient.updateWorkOrderStatus(job.id, { status: 'Accepted' });
        await aminaClient.updateWorkOrderStatus(job.id, { status: 'En route' });
        await aminaClient.updateWorkOrderStatus(job.id, { status: 'On site' });
        const completedJob = await aminaClient.updateWorkOrderStatus(job.id, {
          status: 'Work completed',
        });
        assert.equal(completedJob.status, 'Work completed');
        assert.ok(completedJob.completedAt);

        // Preceding lifecycle requirement: Manager cannot close job while in Work completed
        await assert.rejects(
          async () =>
            managerClient.updateWorkOrderStatus(job.id, {
              status: 'Closed',
            }),
          /Invalid status transition from Work completed to Closed/,
          'Manager cannot close job until Customer confirmed state is reached',
        );

        // Confirmation without a valid signature remains rejected (tested with authorized actor)
        await assert.rejects(
          async () =>
            customerClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Cannot transition to Customer confirmed: valid customer signature record required/,
          'Authorized actor cannot confirm without a valid signature',
        );

        // Also verify dispatcher cannot confirm without signature
        await assert.rejects(
          async () =>
            dispatcherClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Cannot transition to Customer confirmed: valid customer signature record required/,
        );

        // Technician cannot directly transition to Customer confirmed via PATCH /status
        await assert.rejects(
          async () =>
            aminaClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Forbidden: Technicians are not permitted to transition work orders to Customer confirmed/,
          'Technician direct transition to Customer confirmed must be forbidden (HTTP 403)',
        );

        // Anti-spoofing: Technician CANNOT spoof customer role in headers to transition status
        const spoofingClient = new FieldOpsApiClient({
          baseUrl,
          organizationId: 'org-delta',
          actorId: 'tech-amina', // Registered technician identity
          actorName: 'Amina Bello (Spoofed Role)',
          actorRole: 'customer' as any, // Spoofing customer role in request headers
        });
        await assert.rejects(
          async () =>
            spoofingClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Forbidden: Technicians are not permitted to transition work orders to Customer confirmed/,
          'Technician spoofing customer role in headers must be rejected server-side (HTTP 403)',
        );

        const spoofingUserClient = new FieldOpsApiClient({
          baseUrl,
          organizationId: 'org-delta',
          actorId: 'user-amina', // Registered technician user identity
          actorName: 'Amina Bello (Spoofed User Role)',
          actorRole: 'customer' as any,
        });
        await assert.rejects(
          async () =>
            spoofingUserClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Forbidden: Technicians are not permitted to transition work orders to Customer confirmed/,
          'Technician user spoofing customer role must be rejected server-side (HTTP 403)',
        );

        // Technician cannot close a job
        await assert.rejects(
          async () =>
            aminaClient.updateWorkOrderStatus(job.id, {
              status: 'Closed',
            }),
          /Forbidden: Only operations managers and owners may close a work order/,
          'Technician closure attempt must be forbidden (HTTP 403)',
        );

        // 2. Legitimate Customer Sign-off Flow: Technician submits customer-signed record captured on device
        const sigDto: SubmitSignatureDto = {
          signerName: 'Adeleke Ojo',
          signerRoleOrTitle: 'Facilities Director',
          signatureVectorSvg: '<svg><path d="M10 10 L50 50" /></svg>',
        };
        const signature = await aminaClient.submitSignature(job.id, sigDto);
        assert.equal(signature.signerName, 'Adeleke Ojo');
        assert.equal(signature.signerRoleOrTitle, 'Facilities Director');
        assert.equal(signature.workOrderId, job.id);

        // Legitimate sign-off operation on server transitions work order to Customer confirmed
        const confirmedJob = await aminaClient.getWorkOrder(job.id);
        assert.equal(confirmedJob.status, 'Customer confirmed');

        // Persisted signature record is retrievable
        const persistedSig = await aminaClient.getSignature(job.id);
        assert.ok(persistedSig);
        assert.equal(persistedSig.signerName, 'Adeleke Ojo');
        assert.equal(persistedSig.signerRoleOrTitle, 'Facilities Director');

        // Audit trail records signature_captured and status_changed events
        const auditEvents = await aminaClient.getAuditEvents(job.id);
        assert.ok(
          auditEvents.some((e) => e.action === 'signature_captured'),
          'signature_captured audit event must be present',
        );
        assert.ok(
          auditEvents.some(
            (e) =>
              e.action === 'status_changed' &&
              e.summary?.includes('Customer confirmed'),
          ),
          'status_changed to Customer confirmed audit event must be present',
        );

        // Even after signature is captured, technician cannot mutate status to Customer confirmed or Closed via PATCH /status
        await assert.rejects(
          async () =>
            aminaClient.updateWorkOrderStatus(job.id, {
              status: 'Customer confirmed',
            }),
          /Forbidden: Technicians are not permitted to transition work orders to Customer confirmed/,
        );

        await assert.rejects(
          async () =>
            aminaClient.updateWorkOrderStatus(job.id, {
              status: 'Closed',
            }),
          /Forbidden: Only operations managers and owners may close a work order/,
          'Technician closure attempt must be forbidden (HTTP 403)',
        );

        // Dispatcher cannot close job (only Operations Manager or Owner)
        await assert.rejects(
          async () =>
            dispatcherClient.updateWorkOrderStatus(job.id, {
              status: 'Closed',
            }),
          /Forbidden: Only operations managers and owners may close a work order/,
        );

        // Operations Manager can close jobs once Customer confirmed state is reached
        const closedJob = await managerClient.updateWorkOrderStatus(job.id, {
          status: 'Closed',
        });
        assert.equal(closedJob.status, 'Closed');
        assert.equal(closedJob.status, 'Closed');
        assert.ok(closedJob.closedAt);

        // Verify Owner closing permissions on a second job
        const ownerJob = await dispatcherClient.createWorkOrder({
          title: 'Owner Close Test Job',
          instructions: 'Verify owner closure permission',
          priority: 'medium',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-amina',
          checklistTemplateId: 'check-pump-v1',
        });
        await aminaClient.updateWorkOrderStatus(ownerJob.id, {
          status: 'Accepted',
        });
        await aminaClient.updateWorkOrderStatus(ownerJob.id, {
          status: 'En route',
        });
        await aminaClient.updateWorkOrderStatus(ownerJob.id, {
          status: 'On site',
        });
        await aminaClient.updateWorkOrderStatus(ownerJob.id, {
          status: 'Work completed',
        });
        await aminaClient.submitSignature(ownerJob.id, {
          signerName: 'Adeleke Ojo',
          signerRoleOrTitle: 'Facilities Director',
          signatureVectorSvg: '<svg><path d="M10 10 L50 50" /></svg>',
        });
        await customerClient.updateWorkOrderStatus(ownerJob.id, {
          status: 'Customer confirmed',
        });
        const ownerClosed = await ownerClient.updateWorkOrderStatus(
          ownerJob.id,
          { status: 'Closed' },
        );
        assert.equal(ownerClosed.status, 'Closed');
      },
    );

    // --- 5. Signature Ownership, Anti-Reuse & Non-Reassignment ---
    await t.test(
      'signature ownership: associated with exactly one work order, cannot be reused or overwritten',
      async () => {
        // Create Work Order A and Work Order B
        const jobA = await dispatcherClient.createWorkOrder({
          title: 'Signature Ownership Job A',
          instructions: 'First job',
          priority: 'high',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-amina',
          checklistTemplateId: 'check-pump-v1',
        });

        const jobB = await dispatcherClient.createWorkOrder({
          title: 'Signature Ownership Job B',
          instructions: 'Second job',
          priority: 'high',
          customerId: 'cust-dangote',
          siteId: 'site-apapa',
          assetId: 'asset-gen-1',
          assignedTechnicianId: 'tech-amina',
          checklistTemplateId: 'check-pump-v1',
        });

        // Advance both to Work completed
        await aminaClient.updateWorkOrderStatus(jobA.id, {
          status: 'Accepted',
        });
        await aminaClient.updateWorkOrderStatus(jobA.id, {
          status: 'En route',
        });
        await aminaClient.updateWorkOrderStatus(jobA.id, { status: 'On site' });
        await aminaClient.updateWorkOrderStatus(jobA.id, {
          status: 'Work completed',
        });

        await aminaClient.updateWorkOrderStatus(jobB.id, {
          status: 'Accepted',
        });
        await aminaClient.updateWorkOrderStatus(jobB.id, {
          status: 'En route',
        });
        await aminaClient.updateWorkOrderStatus(jobB.id, { status: 'On site' });
        await aminaClient.updateWorkOrderStatus(jobB.id, {
          status: 'Work completed',
        });

        // Capture signature on Job A
        const sigA = await aminaClient.submitSignature(jobA.id, {
          signerName: 'Chief Customer A',
          signerRoleOrTitle: 'Plant Manager',
          signatureVectorSvg: '<svg><path d="M0 0 L10 10" /></svg>',
        });
        assert.equal(sigA.workOrderId, jobA.id);

        // Job B cannot use Job A's signature; confirming Job B must fail
        await assert.rejects(
          async () =>
            customerClient.updateWorkOrderStatus(jobB.id, {
              status: 'Customer confirmed',
            }),
          /Cannot transition to Customer confirmed: valid customer signature record required/,
          'Job B must not reuse Job A signature',
        );

        // Submitting duplicate signature to Job A must fail
        await assert.rejects(
          async () =>
            aminaClient.submitSignature(jobA.id, {
              signerName: 'Another Signer',
              signerRoleOrTitle: 'Visitor',
              signatureVectorSvg: '<svg><path d="M5 5" /></svg>',
            }),
          /Customer signature already captured for work order/,
          'Overwriting an existing signature must be rejected',
        );

        // Confirm and close Job A
        await customerClient.updateWorkOrderStatus(jobA.id, {
          status: 'Customer confirmed',
        });
        await managerClient.updateWorkOrderStatus(jobA.id, {
          status: 'Closed',
        });

        // Attempting to submit signature to terminal Closed job must fail
        await assert.rejects(
          async () =>
            aminaClient.submitSignature(jobA.id, {
              signerName: 'Post Close Signer',
              signerRoleOrTitle: 'Auditor',
              signatureVectorSvg: '<svg><path d="M0 0" /></svg>',
            }),
          /Cannot submit signature for work order in terminal state Closed/,
        );
      },
    );

    await t.test(
      'signature parser deterministically extracts path data across persisted formats and edge cases',
      () => {
        // Format A: Complete SVG document from cross-app integration fixture
        const svgDocSingle =
          '<svg viewBox="0 0 300 150"><path d="M 10 80 Q 50 10 90 80 T 170 80" stroke="#000" /></svg>';
        assert.deepEqual(parseSignaturePaths(svgDocSingle), [
          'M 10 80 Q 50 10 90 80 T 170 80',
        ]);

        // Format B: Complete SVG document with multiple path elements
        const svgDocMulti =
          '<svg><path d="M10 10 L50 50" /><path d="M60 60 L100 100" /></svg>';
        assert.deepEqual(parseSignaturePaths(svgDocMulti), [
          'M10 10 L50 50',
          'M60 60 L100 100',
        ]);

        // Format C: Raw SVG path command data from mobile PanResponder capture
        const rawMobilePath = 'M10,20 l0.1,0.1 L30,40';
        assert.deepEqual(parseSignaturePaths(rawMobilePath), [
          'M10,20 l0.1,0.1 L30,40',
        ]);

        // Format D: Raw single path data without XML wrapping
        const rawSinglePath = 'M 10 80 Q 50 10 90 80 T 170 80';
        assert.deepEqual(parseSignaturePaths(rawSinglePath), [
          'M 10 80 Q 50 10 90 80 T 170 80',
        ]);

        // Edge case: empty string and whitespace
        assert.deepEqual(parseSignaturePaths(''), []);
        assert.deepEqual(parseSignaturePaths('   \n\t  '), []);

        // Edge case: null and undefined
        assert.deepEqual(parseSignaturePaths(null), []);
        assert.deepEqual(parseSignaturePaths(undefined), []);

        // Edge case: unsupported/malformed text (no valid path commands)
        assert.deepEqual(
          parseSignaturePaths('This is plain text with no path data'),
          [],
        );

        // Security check: script injection attempt does not produce valid paths
        assert.deepEqual(
          parseSignaturePaths('<script>alert("xss")</script>'),
          [],
        );
      },
    );

    // --- 5. Mobile HTTP Transport Behavior & Observability ---
    await t.test(
      'HttpTechnicianService errors when server is unreachable and exposes service mode',
      async () => {
        // Configured with valid mock server
        const httpService = new HttpTechnicianService(baseUrl);
        assert.equal(httpService.getServiceMode(), 'http');
        assert.equal(httpService.getConnectionStatus(), 'connected');

        // Fetch checklist via mock API
        const checklist = await httpService.getChecklist(
          { organizationId: 'org-delta', technicianId: 'tech-amina' },
          'check-pump-v1',
        );
        assert.ok(checklist);
        assert.equal(checklist.id, 'check-pump-v1');

        // Configured with invalid/unreachable URL (e.g. port 9999)
        const brokenHttpService = new HttpTechnicianService(
          'http://127.0.0.1:9999',
        );
        assert.equal(brokenHttpService.getServiceMode(), 'http');

        // MUST NOT silently return fixture data; MUST throw actionable error
        await assert.rejects(
          async () =>
            brokenHttpService.listAssignedWorkOrders({
              organizationId: 'org-delta',
              technicianId: 'tech-amina',
            }),
          /\[HttpTechnicianService\] Failed to list assigned work orders/,
          'Unreachable server must produce an error instead of silently returning fixture data',
        );

        assert.equal(brokenHttpService.getConnectionStatus(), 'error');

        // Unconfigured service: uses fixtures mode
        const fixtureService = new HttpTechnicianService('');
        assert.equal(fixtureService.getServiceMode(), 'fixtures');
        assert.equal(fixtureService.getConnectionStatus(), 'unconfigured');
        const fixtureList = await fixtureService.listAssignedWorkOrders({
          organizationId: 'org-delta',
          technicianId: 'tech-amina',
        });
        assert.ok(fixtureList.items.length > 0);
      },
    );
  } finally {
    await close();
  }
});
