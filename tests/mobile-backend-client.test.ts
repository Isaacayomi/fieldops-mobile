import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MobileBackendClient,
  type TokenStorageAdapter,
} from '../src/services/api/backendClient';
import { HttpAuthService } from '../src/services/http/HttpAuthService';
import { LiveTechnicianService } from '../src/services/http/LiveTechnicianService';

const createMemoryStorage = (): TokenStorageAdapter => {
  const store = new Map<string, string>();
  return {
    async getItem(key) {
      return store.get(key) ?? null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
    async removeItem(key) {
      store.delete(key);
    },
  };
};

test('MobileBackendClient silently refreshes expired token on 401 and retries', async () => {
  let attempt = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.endsWith('/auth/refresh')) {
      return new Response(
        JSON.stringify({
          tokens: {
            accessToken: 'acc-fresh',
            refreshToken: 'ref-fresh',
            expiresIn: 900,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    attempt += 1;
    const headers = (init?.headers as Record<string, string>) ?? {};
    if (attempt === 1) {
      assert.equal(headers['Authorization'], 'Bearer acc-old');
      return new Response(
        JSON.stringify({
          error: { code: 'UNAUTHORIZED', message: 'Expired' },
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    }

    assert.equal(headers['Authorization'], 'Bearer acc-fresh');
    assert.equal(headers['X-Organization-Id'], 'org-1');
    return new Response(
      JSON.stringify({
        items: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  const client = new MobileBackendClient({
    baseUrl: 'http://localhost:4000',
    fetchFn: mockFetch,
    storage: createMemoryStorage(),
  });

  await client.setTokens({
    accessToken: 'acc-old',
    refreshToken: 'ref-old',
    expiresIn: 900,
  });
  await client.setOrganizationId('org-1');

  const res = await client.listWorkOrders();
  assert.equal(res.items.length, 0);
  assert.equal(attempt, 2);
});

test('HttpAuthService registers, signs in, restores session from AsyncStorage, switches org, and signs out', async () => {
  const storage = createMemoryStorage();
  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.endsWith('/auth/register')) {
      return new Response(
        JSON.stringify({
          user: {
            id: 'user-new',
            email: 'new@fieldops.test',
            firstName: 'Ada',
            lastName: 'Lovelace',
          },
          organization: {
            id: 'org-new',
            name: 'Ada Ops',
            slug: 'ada-ops-123',
          },
          role: 'OWNER',
          tokens: {
            accessToken: 'acc-reg',
            refreshToken: 'ref-reg',
            expiresIn: 900,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/auth/login')) {
      return new Response(
        JSON.stringify({
          user: {
            id: 'user-1',
            email: 'tech@fieldops.test',
            firstName: 'Amina',
            lastName: 'Bello',
          },
          memberships: [
            {
              organizationId: 'org-1',
              organizationName: 'Apex Field',
              organizationSlug: 'apex-field',
              role: 'TECHNICIAN',
            },
            {
              organizationId: 'org-2',
              organizationName: 'Beta Ops',
              organizationSlug: 'beta-ops',
              role: 'TECHNICIAN',
            },
          ],
          tokens: {
            accessToken: 'acc-1',
            refreshToken: 'ref-1',
            expiresIn: 900,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/auth/me')) {
      return new Response(
        JSON.stringify({
          user: {
            id: 'user-1',
            email: 'tech@fieldops.test',
            firstName: 'Amina',
            lastName: 'Bello',
          },
          memberships: [
            {
              organizationId: 'org-1',
              organizationName: 'Apex Field',
              organizationSlug: 'apex-field',
              role: 'TECHNICIAN',
            },
            {
              organizationId: 'org-2',
              organizationName: 'Beta Ops',
              organizationSlug: 'beta-ops',
              role: 'TECHNICIAN',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/auth/logout')) {
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const client = new MobileBackendClient({
    baseUrl: 'http://localhost:4000',
    fetchFn: mockFetch,
    storage,
  });
  const auth = new HttpAuthService(client);

  const registered = await auth.signUp({
    email: 'new@fieldops.test',
    password: 'Password123!',
    firstName: 'Ada',
    lastName: 'Lovelace',
    organizationName: 'Ada Ops',
  });
  assert.equal(registered.user.name, 'Ada Lovelace');
  assert.equal(registered.activeOrganizationId, 'org-new');

  const session = await auth.signIn('tech@fieldops.test', 'Password123!');
  assert.equal(session.user.name, 'Amina Bello');
  assert.equal(session.activeOrganizationId, 'org-1');

  const switched = await auth.selectOrganization('org-2');
  assert.equal(switched.activeOrganizationId, 'org-2');

  const restored = await auth.restore();
  assert.equal(restored?.activeOrganizationId, 'org-2');

  await auth.signOut();
  const afterLogout = await auth.restore();
  assert.equal(afterLogout, null);
});

test('LiveTechnicianService executes status transitions, checklists, evidence presign, and signatures', async () => {
  const seenCalls: Array<{ url: string; headers: Record<string, string> }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString();
    seenCalls.push({
      url,
      headers: (init?.headers as Record<string, string>) ?? {},
    });

    if (url.endsWith('/transition')) {
      return new Response(
        JSON.stringify({
          workOrder: {
            id: 'wo-1',
            organizationId: 'org-1',
            referenceNumber: 'WO-1001',
            title: 'Inspect Chiller',
            instructions: null,
            priority: 'HIGH',
            status: 'ON_SITE',
            dueDate: null,
            siteId: 'site-1',
            assetId: null,
            createdById: 'user-owner',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (url.endsWith('/checklists')) {
      return new Response(JSON.stringify({ checklistResponse: { id: 'c-1' } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.endsWith('/evidence/upload-url')) {
      return new Response(
        JSON.stringify({
          objectKey: 'org-1/work-orders/wo-1/evidence/abc.jpg',
          uploadUrl: 'https://storage.fieldops.local/upload/abc.jpg',
          publicUrl: 'https://storage.fieldops.local/abc.jpg',
          expiresInSeconds: 300,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (url.endsWith('/evidence')) {
      return new Response(JSON.stringify({ evidence: { id: 'ev-1' } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.endsWith('/signature')) {
      return new Response(JSON.stringify({ signature: { id: 'sig-1' } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    throw new Error(`Unexpected URL: ${url}`);
  };

  const client = new MobileBackendClient({
    baseUrl: 'http://localhost:4000',
    fetchFn: mockFetch,
    storage: createMemoryStorage(),
  });
  await client.setTokens({
    accessToken: 'acc-1',
    refreshToken: 'ref-1',
    expiresIn: 900,
  });

  const service = new LiveTechnicianService(client);
  const scope = { organizationId: 'org-1', technicianId: 'tech-1' };

  const updated = await service.updateStatus(scope, 'wo-1', 'On site');
  assert.equal(updated.workOrder.status, 'On site');
  assert.ok(seenCalls[0]!.headers['Idempotency-Key']);

  await service.submitChecklist(scope, 'wo-1', {
    pressure_ok: { itemId: 'pressure_ok', type: 'yesNo', value: true },
  });
  await service.addEvidence(scope, 'wo-1', 'After', 'file:///photo.jpg');
  await service.submitSignature(scope, 'wo-1', 'Jane Doe', 'Manager', 'M0 0 L10 10');

  assert.equal(seenCalls.length, 5);
});
