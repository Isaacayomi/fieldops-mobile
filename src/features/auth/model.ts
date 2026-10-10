import type { OrganizationRole } from '../work-orders/model';
export type Membership = {
  organizationId: string;
  organizationName: string;
  timezone: string;
  technicianId: string;
  role: OrganizationRole;
};
export type Session = {
  user: { id: string; name: string; email: string };
  memberships: readonly Membership[];
  activeOrganizationId: string | null;
};
export function activeMembership(session: Session | null) {
  return (
    session?.memberships.find(
      (m) => m.organizationId === session.activeOrganizationId,
    ) ?? null
  );
}
export function entryDestination(
  session: Session | null,
): '/sign-in' | '/organizations' | '/today' {
  return !session
    ? '/sign-in'
    : activeMembership(session)
      ? '/today'
      : '/organizations';
}
