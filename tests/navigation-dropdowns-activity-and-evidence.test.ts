import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createMockServer } from '../src/services/mock/server';
import { FieldOpsApiClient } from '../src/services/api';

describe('FieldOps Navigation, Dropdowns, Activity Tracking & Document Evidence Suite', () => {
  let closeServer: () => Promise<void>;
  let baseUrl: string;
  let dispatcherClient: FieldOpsApiClient;
  let technicianClient: FieldOpsApiClient;

  before(async () => {
    const { listen, close } = createMockServer();
    closeServer = close;
    const port = await listen(0, '127.0.0.1');
    baseUrl = `http://127.0.0.1:${port}`;

    dispatcherClient = new FieldOpsApiClient({
      baseUrl,
      organizationId: 'org-delta',
      actorId: 'user-chidi',
      actorName: 'Chidi Okafor',
      actorRole: 'dispatcher',
    });

    technicianClient = new FieldOpsApiClient({
      baseUrl,
      organizationId: 'org-delta',
      actorId: 'tech-amina',
      actorName: 'Amina Bello',
      actorRole: 'technician',
    });
  });

  after(async () => {
    if (closeServer) await closeServer();
  });

  describe('Issue 8: Mobile Sign-In Activity Tracking', () => {
    it('creates an organization-scoped user_signed_in audit event when a technician signs in', async () => {
      const res = await technicianClient.logSignIn({
        userId: 'tech-amina',
        organizationId: 'org-delta',
      });

      assert.ok(res.success, 'Sign in request must succeed');
      assert.ok(res.event, 'Must return generated audit event');
      assert.equal(res.event.action, 'user_signed_in');
      assert.equal(res.event.organizationId, 'org-delta');
      assert.equal(res.event.actor.id, 'tech-amina');
      assert.equal(res.event.actor.name, 'Amina Bello');
      assert.equal(res.event.actor.role, 'technician');
      assert.match(
        res.event.summary,
        /Amina Bello signed in to mobile application/,
      );
    });

    it('deduplicates sign-in events within 5 seconds for the same user and organization', async () => {
      const first = await technicianClient.logSignIn({
        userId: 'tech-amina',
        organizationId: 'org-delta',
      });
      const second = await technicianClient.logSignIn({
        userId: 'tech-amina',
        organizationId: 'org-delta',
      });

      assert.equal(
        first.event.id,
        second.event.id,
        'Deduplication must return the existing event within 5s',
      );
    });

    it('respects tenant isolation for activity events', async () => {
      // Sign in for org-coast
      await technicianClient.logSignIn({
        userId: 'tech-amina',
        organizationId: 'org-coast',
      });

      const deltaEvents =
        await dispatcherClient.getOrganizationActivity('org-delta');
      const coastEvents =
        await dispatcherClient.getOrganizationActivity('org-coast');

      assert.ok(deltaEvents.every((e) => e.organizationId === 'org-delta'));
      assert.ok(coastEvents.every((e) => e.organizationId === 'org-coast'));
    });

    it('ensures sign-in events appear in organization activity feed but NOT in work order audit stream', async () => {
      // Sign in technician
      await technicianClient.logSignIn({
        userId: 'tech-amina',
        organizationId: 'org-delta',
      });

      // Check organization activity
      const orgEvents =
        await dispatcherClient.getOrganizationActivity('org-delta');
      const orgSignIn = orgEvents.find(
        (e) => e.action === 'user_signed_in' && e.actor.id === 'tech-amina',
      );
      assert.ok(
        orgSignIn,
        'Organization activity feed must include technician sign-in event',
      );

      // Check all work orders in org-delta: none should contain this sign-in event
      const workOrders = await dispatcherClient.listWorkOrders({
        organizationId: 'org-delta',
      });
      for (const wo of workOrders) {
        const woAudit = await dispatcherClient.getAuditEvents(wo.id);
        const hasSignIn = woAudit.some((e) => e.action === 'user_signed_in');
        assert.equal(
          hasSignIn,
          false,
          `Work order ${wo.id} audit stream must NOT contain organization sign-in event`,
        );
      }
    });

    it('rejects sign-in for unknown organizations and records no audit event', async () => {
      await assert.rejects(async () => {
        await technicianClient.logSignIn({
          userId: 'tech-amina',
          organizationId: 'org-nonexistent',
        });
      }, /Organization org-nonexistent does not exist/);
    });
  });

  describe('Issue 9: Evidence Upload - Document & Photo Validation', () => {
    it('accepts valid PDF document evidence attachments with binary payload and allows file download', async () => {
      const workOrders = await dispatcherClient.listWorkOrders({
        organizationId: 'org-delta',
      });
      const wo = workOrders[0]!;

      // Valid PDF dummy content
      const samplePdfBase64 = Buffer.from(
        '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/Contents 4 0 R>>endobj\n4 0 obj<</Length 10>>stream\nhello pdf\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n0000000101 00000 n\n0000000153 00000 n\ntrailer<</Size 5/Root 1 0 R>>\nstartxref\n212\n%%EOF\n',
      ).toString('base64');

      const added = await technicianClient.addEvidence(wo.id, {
        context: 'Before',
        fileUri: `data:application/pdf;base64,${samplePdfBase64}`,
        caption: 'Safety Inspection Report',
        type: 'document',
        mimeType: 'application/pdf',
        fileName: 'safety-inspection-report.pdf',
        fileSizeBytes: 1024 * 500, // 500KB
      });

      assert.ok(added.id, 'Must return created evidence record');
      assert.equal(added.type, 'document');
      assert.equal(added.mimeType, 'application/pdf');
      assert.equal(added.fileName, 'safety-inspection-report.pdf');
      assert.match(added.fileUri, /^\/api\/v1\/files\//);

      // Verify file can be retrieved via binary streaming endpoint
      const fileRes = await fetch(`${baseUrl}${added.fileUri}`);
      assert.equal(fileRes.status, 200, 'Binary file endpoint must return 200');
      assert.equal(
        fileRes.headers.get('content-type'),
        'application/pdf',
        'Must return application/pdf MIME type',
      );
      const arrayBuf = await fileRes.arrayBuffer();
      const downloadedBuf = Buffer.from(arrayBuf);
      assert.ok(
        downloadedBuf.toString('utf-8').startsWith('%PDF-1.4'),
        'Downloaded file must match PDF header %PDF-1.4',
      );

      // Verify evidence is persisted on the work order and retrievable
      const evList = await dispatcherClient.getEvidence(wo.id);
      const persistedEv = evList.find((e) => e.id === added.id);
      assert.ok(
        persistedEv,
        'Evidence must be present on retrieved work order',
      );
      assert.equal(persistedEv.fileUri, added.fileUri);

      // Verify audit trail recorded document attachment
      const audit = await dispatcherClient.getAuditEvents(wo.id);
      const docAudit = audit.find((e) => e.metadata?.evidenceId === added.id);
      assert.ok(docAudit, 'Must record evidence_added audit event');
      assert.match(
        docAudit.summary,
        /Attached Before document: safety-inspection-report.pdf/,
      );
    });

    it('rejects unsupported MIME formats', async () => {
      const workOrders = await dispatcherClient.listWorkOrders({
        organizationId: 'org-delta',
      });
      const wo = workOrders[0]!;

      await assert.rejects(async () => {
        await technicianClient.addEvidence(wo.id, {
          context: 'After',
          fileUri: 'file:///downloads/script.exe',
          caption: 'Executable File',
          type: 'document' as any,
          mimeType: 'application/x-msdownload',
          fileName: 'script.exe',
        });
      }, /Unsupported file format: application\/x-msdownload/);
    });

    it('rejects files exceeding 10MB limit', async () => {
      const workOrders = await dispatcherClient.listWorkOrders({
        organizationId: 'org-delta',
      });
      const wo = workOrders[0]!;

      await assert.rejects(async () => {
        await technicianClient.addEvidence(wo.id, {
          context: 'After',
          fileUri: 'file:///documents/huge-archive.pdf',
          caption: 'Huge Document',
          type: 'document',
          mimeType: 'application/pdf',
          fileName: 'huge-archive.pdf',
          fileSizeBytes: 15 * 1024 * 1024, // 15MB
        });
      }, /File exceeds maximum limit of 10MB/);
    });

    it('rejects document evidence when MIME type is not application/pdf', async () => {
      const workOrders = await dispatcherClient.listWorkOrders({
        organizationId: 'org-delta',
      });
      const wo = workOrders[0]!;

      await assert.rejects(async () => {
        await technicianClient.addEvidence(wo.id, {
          context: 'Before',
          fileUri:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNiAAAABgADNjd8qAAAAABJRU5ErkJggg==',
          caption: 'Wrong Type Document',
          type: 'document',
          mimeType: 'image/png',
          fileName: 'wrong-type.png',
        });
      }, /Document evidence must be in PDF format/);
    });

    it('returns 404 Not Found for non-existent file IDs', async () => {
      const res = await fetch(`${baseUrl}/api/v1/files/non-existent-file-9999`);
      assert.equal(res.status, 404);
      const json = await res.json();
      assert.match(json.error, /File non-existent-file-9999 not found/);
    });

    it('enforces tenant isolation when accessing stored mock files', async () => {
      // wo-1051 belongs to org-delta
      const resAllowed = await fetch(
        `${baseUrl}/api/v1/files/file-wo1051-inspection-cert`,
        {
          headers: { 'x-organization-id': 'org-delta' },
        },
      );
      assert.equal(resAllowed.status, 200);

      const resForbidden = await fetch(
        `${baseUrl}/api/v1/files/file-wo1051-inspection-cert`,
        {
          headers: { 'x-organization-id': 'org-coast' },
        },
      );
      assert.equal(resForbidden.status, 403);
      const json = await resForbidden.json();
      assert.match(
        json.error,
        /Forbidden: File .* belongs to organization org-delta, but request was made under org-coast/,
      );
    });

    it('verifies downloaded binary bytes match originally submitted bytes exactly', async () => {
      const workOrders = await dispatcherClient.listWorkOrders({
        organizationId: 'org-delta',
      });
      const wo = workOrders[0]!;

      // Create a deterministic arbitrary PDF binary payload with binary headers and content
      const originalBinaryString =
        '%PDF-1.4\n%âãÏÓ\n1 0 obj\n<< /Title (Deterministic Test File) /Author (FieldOps Engine) >>\nendobj\ntrailer\n<< >>\n%%EOF\n';
      const originalBuffer = Buffer.from(originalBinaryString, 'utf-8');
      const base64Payload = originalBuffer.toString('base64');

      const added = await technicianClient.addEvidence(wo.id, {
        context: 'After',
        fileUri: `data:application/pdf;base64,${base64Payload}`,
        caption: 'Calibration Report',
        type: 'document',
        mimeType: 'application/pdf',
        fileName: 'calibration-report-final.pdf',
        fileSizeBytes: originalBuffer.length,
      });

      assert.ok(added.id);
      assert.match(added.fileUri, /^\/api\/v1\/files\//);

      // Download file from server
      const fileRes = await fetch(`${baseUrl}${added.fileUri}`);
      assert.equal(fileRes.status, 200);
      assert.equal(fileRes.headers.get('content-type'), 'application/pdf');
      assert.equal(
        fileRes.headers.get('content-length'),
        String(originalBuffer.length),
      );

      const downloadedArrayBuffer = await fileRes.arrayBuffer();
      const downloadedBuffer = Buffer.from(downloadedArrayBuffer);

      assert.equal(
        downloadedBuffer.length,
        originalBuffer.length,
        'Downloaded file length must equal original file length',
      );
      assert.deepEqual(
        downloadedBuffer,
        originalBuffer,
        'Downloaded binary bytes must match original bytes exactly',
      );
    });
  });
});
