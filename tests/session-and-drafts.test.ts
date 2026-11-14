import assert from 'node:assert/strict';
import test from 'node:test';
import { MockAuthService } from '../src/services/mock/MockAuthService';
import { MockLocalCommands } from '../src/services/mock/MockLocalCommands';
import { MockTechnicianService } from '../src/services/mock/MockTechnicianService';
import { demoAccount, demoSession } from '../src/services/mock/authFixtures';
import { activeMembership, entryDestination } from '../src/features/auth/model';
import { agendaGroup, dateKey } from '../src/features/work-orders/agenda';
import { workOrders, technicians } from '../src/services/mock/fixtures';

test('entry requires authentication and a valid selected membership', async () => {
  const auth = new MockAuthService();
  assert.equal(entryDestination(await auth.restore()), '/sign-in');
  await assert.rejects(auth.signIn(demoAccount.email, 'wrong'));
  assert.equal(await auth.restore(), null);
  const session = await auth.signIn(
    demoAccount.email.toUpperCase(),
    demoAccount.password,
  );
  assert.equal(entryDestination(session), '/organizations');
  assert.equal(
    entryDestination({ ...session, activeOrganizationId: 'unknown' }),
    '/organizations',
  );
  await assert.rejects(auth.selectOrganization('unknown'));
  const selected = await auth.selectOrganization('org-delta');
  assert.equal(entryDestination(selected), '/today');
  assert.equal(activeMembership(selected)?.technicianId, 'tech-amina');
  assert.equal((await auth.restore())?.activeOrganizationId, 'org-delta');
  selected.activeOrganizationId = 'unknown';
  assert.equal((await auth.restore())?.activeOrganizationId, 'org-delta');
  await auth.signOut();
  assert.equal(await auth.restore(), null);
  for (const m of demoSession.memberships)
    assert.ok(
      technicians.some(
        (t) => t.id === m.technicianId && t.organizationId === m.organizationId,
      ),
    );
});

test('draft commands are scoped, detached, session-only and do not alter lifecycle', async () => {
  const reads = new MockTechnicianService();
  const commands = new MockLocalCommands(reads);
  const scope = { organizationId: 'org-delta', technicianId: 'tech-amina' };
  await commands.saveResponses(scope, 'wo-1048', {
    'pump-leak': { itemId: 'pump-leak', type: 'yesNo', value: false },
  });
  await Promise.all([
    commands.addEvidence(scope, 'wo-1048', {
      uri: 'file:///one.jpg',
      context: 'Before',
    }),
    commands.addEvidence(scope, 'wo-1048', {
      uri: 'file:///two.jpg',
      context: 'After',
    }),
  ]);
  assert.equal(commands.getDraft(scope, 'wo-1048').evidence.length, 2);
  assert.equal(
    commands.getDraft({ ...scope, organizationId: 'org-coast' }, 'wo-1048')
      .evidence.length,
    0,
  );
  await assert.rejects(commands.saveNote(scope, 'wo-1050', 'Unauthorized'));
  await assert.rejects(
    commands.saveResponses(scope, 'wo-1048', {
      n: { itemId: 'n', type: 'numeric', value: NaN },
    }),
  );
  const draft = commands.getDraft(scope, 'wo-1048');
  draft.notes = 'external change';
  assert.equal(commands.getDraft(scope, 'wo-1048').notes, '');
  assert.equal(
    (await reads.getWorkOrder(scope, 'wo-1048'))?.workOrder.status,
    'Assigned',
  );
  commands.clear();
  assert.equal(commands.getDraft(scope, 'wo-1048').evidence.length, 0);
});

test('sign-out invalidates a pending mock command', async () => {
  const commands = new MockLocalCommands(new MockTechnicianService());
  const pending = commands.saveNote(
    { organizationId: 'org-delta', technicianId: 'tech-amina' },
    'wo-1048',
    'Must not survive',
  );
  commands.clear();
  await assert.rejects(pending, /Session ended/);
});

test('checklist drafts, notes, and photos persist across app restart and are rehydrated', async () => {
  const reads = new MockTechnicianService();
  const commands1 = new MockLocalCommands(reads);
  const scope = { organizationId: 'org-delta', technicianId: 'tech-amina' };

  // 1. Technician records checklist, notes, and photos
  await commands1.saveResponses(scope, 'wo-1048', {
    'pump-leak': { itemId: 'pump-leak', type: 'yesNo', value: true },
  });
  await commands1.saveNote(scope, 'wo-1048', 'Persistent inspection note');
  await commands1.addEvidence(scope, 'wo-1048', {
    uri: 'file:///persistent-photo.jpg',
    context: 'Before',
  });

  // 2. Simulate app termination/restart: create new service instance without calling clear()
  const commands2 = new MockLocalCommands(reads);
  await commands2.rehydrate();

  // 3. Verify drafts survived termination
  const rehydrated = commands2.getDraft(scope, 'wo-1048');
  assert.equal(rehydrated.notes, 'Persistent inspection note');
  assert.equal(rehydrated.evidence.length, 1);
  assert.equal(rehydrated.evidence[0]?.uri, 'file:///persistent-photo.jpg');
  assert.equal(rehydrated.responses['pump-leak']?.type, 'yesNo');
  assert.equal(rehydrated.responses['pump-leak']?.value, true);

  // Clean up
  commands2.clear();
});

test('sign-out preserves unfinished drafts in local storage for the user while clearing memory session', async () => {
  const reads = new MockTechnicianService();
  const commands = new MockLocalCommands(reads);
  const scopeA = { organizationId: 'org-delta', technicianId: 'tech-amina' };
  const scopeB = { organizationId: 'org-delta', technicianId: 'tech-other' };

  // 1. Amina creates uncompleted drafts
  await commands.saveResponses(scopeA, 'wo-1048', {
    'pump-leak': { itemId: 'pump-leak', type: 'yesNo', value: false },
  });
  await commands.saveNote(
    scopeA,
    'wo-1048',
    'Draft note that must not be lost',
  );

  // 2. Technician signs out: active session memory is cleared
  commands.clear();
  assert.equal(commands.getDraft(scopeA, 'wo-1048').notes, '');

  // 3. Re-authenticating / signing back in rehydrates Amina's drafts from local persistent storage
  await commands.rehydrate();
  assert.equal(
    commands.getDraft(scopeA, 'wo-1048').notes,
    'Draft note that must not be lost',
  );

  // 4. Strict isolation: another technician signing in on the same device sees empty drafts
  assert.equal(commands.getDraft(scopeB, 'wo-1048').notes, '');
  assert.equal(commands.listDrafts(scopeB).length, 0);

  // Clean up
  await commands.purgeAll();
});

test('agenda uses organization-local dates across month and midnight boundaries', () => {
  assert.equal(dateKey('2026-10-10T23:30:00Z', 'Africa/Lagos'), '2026-10-11');
  const job = workOrders.find((w) => w.id === 'wo-1048')!;
  assert.equal(
    agendaGroup(job, '2026-10-11T08:00:00+01:00', 'Africa/Lagos'),
    'Due today',
  );
  assert.equal(
    agendaGroup(
      { ...job, dueAt: '2026-09-30T10:00:00+01:00' },
      '2026-10-01T08:00:00+01:00',
      'Africa/Lagos',
    ),
    'Overdue',
  );
  assert.equal(
    agendaGroup(
      { ...job, dueAt: null },
      '2026-10-01T08:00:00+01:00',
      'Africa/Lagos',
    ),
    'No due date',
  );
});
