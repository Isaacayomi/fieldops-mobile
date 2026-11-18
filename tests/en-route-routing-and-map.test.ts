import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveExecutionTask,
  executionHref,
} from '../src/features/work-orders/navigation';
import { OsrmRoutingProvider } from '../src/services/routing/osrmRoutingProvider';
import {
  DEFAULT_TILE_PROVIDER,
  TILE_PROVIDERS,
} from '../src/services/map/TileProvider';
import { MockTechnicianService } from '../src/services/mock/MockTechnicianService';

const scope = { organizationId: 'org-delta', technicianId: 'tech-amina' };

test('navigation routing correctly maps en-route execution task', () => {
  assert.equal(resolveExecutionTask('en-route'), 'en-route');
  const href = executionHref('wo-1048', 'en-route');
  assert.deepEqual(href, {
    pathname: '/jobs/[id]/[task]',
    params: { id: 'wo-1048', task: 'en-route' },
  });
});

test('mock technician service supplies valid site coordinates through API contract', async () => {
  const service = new MockTechnicianService();
  const northSite = await service.getSite(scope, 'site-north');
  assert.ok(northSite);
  assert.equal(typeof northSite.latitude, 'number');
  assert.equal(typeof northSite.longitude, 'number');
  assert.equal(northSite.latitude, 6.6018);
  assert.equal(northSite.longitude, 3.3515);

  const eastSite = await service.getSite(scope, 'site-east');
  assert.ok(eastSite);
  assert.equal(eastSite.latitude, 6.4474);
  assert.equal(eastSite.longitude, 3.3642);
});

test('tile provider configuration matches Industrial Precision and attribution rules', () => {
  assert.equal(DEFAULT_TILE_PROVIDER.id, 'esriGrayCanvas');
  assert.ok(DEFAULT_TILE_PROVIDER.attribution.includes('Esri'));
  assert.ok(DEFAULT_TILE_PROVIDER.attribution.includes('OpenStreetMap'));
  assert.ok(DEFAULT_TILE_PROVIDER.urlTemplate.includes('arcgisonline.com'));

  const osm = TILE_PROVIDERS.osmStandard;
  assert.ok(osm);
  assert.ok(osm.attribution.includes('OpenStreetMap'));
  assert.ok(osm.attribution.includes('contributors'));
  assert.ok(osm.urlTemplate.includes('tile.openstreetmap.org'));
});

test('OsrmRoutingProvider gracefully handles invalid or non-finite coordinates', async () => {
  const provider = new OsrmRoutingProvider(
    'https://router.project-osrm.org',
    1000,
  );

  // Invalid coordinates fail cleanly to null without throwing
  const res1 = await provider.calculateRoute(
    { latitude: NaN, longitude: 3.3515 },
    { latitude: 6.6018, longitude: 3.3515 },
  );
  assert.equal(res1, null);

  const res2 = await provider.calculateRoute(
    { latitude: 6.6018, longitude: 3.3515 },
    { latitude: Infinity, longitude: 3.3515 },
  );
  assert.equal(res2, null);
});

test('OsrmRoutingProvider handles unreachable server or timeout by returning null without fabricating data', async () => {
  // Point to non-routable dummy host with 100ms timeout
  const provider = new OsrmRoutingProvider('http://127.0.0.1:54999', 100);
  const result = await provider.calculateRoute(
    { latitude: 6.5244, longitude: 3.3792 },
    { latitude: 6.6018, longitude: 3.3515 },
  );
  // Must return null, proving no straight-line or invented geometry is substituted
  assert.equal(result, null);
});

test('work order lifecycle advances through Assigned -> Accepted -> En route -> On site', async () => {
  const service = new MockTechnicianService();
  const workOrder = await service.getWorkOrder(scope, 'wo-1048');
  assert.ok(workOrder);
  assert.equal(workOrder.workOrder.status, 'Assigned');

  // Transition to Accepted
  await service.updateStatus(scope, 'wo-1048', 'Accepted');
  const acceptedSnapshot = await service.getWorkOrder(scope, 'wo-1048');
  assert.ok(acceptedSnapshot);
  assert.equal(acceptedSnapshot.workOrder.status, 'Accepted');

  // Transition to En route
  await service.updateStatus(scope, 'wo-1048', 'En route');
  const enRouteSnapshot = await service.getWorkOrder(scope, 'wo-1048');
  assert.ok(enRouteSnapshot);
  assert.equal(enRouteSnapshot.workOrder.status, 'En route');

  // Transition to On site
  await service.updateStatus(scope, 'wo-1048', 'On site');
  const onSiteSnapshot = await service.getWorkOrder(scope, 'wo-1048');
  assert.ok(onSiteSnapshot);
  assert.equal(onSiteSnapshot.workOrder.status, 'On site');
});
