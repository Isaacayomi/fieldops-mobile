import type { Membership, Session } from '../../features/auth/model';
import type { OrganizationRole } from '../../features/work-orders/model';
import type { AuthService, SignUpInput } from '../contracts/AuthService';
import type {
  BackendMembershipSummary,
  BackendUser,
  MobileBackendClient,
} from '../api/backendClient';

const mapSession = (
  user: BackendUser,
  rawMemberships: BackendMembershipSummary[],
  preferredOrgId: string | null,
): Session => {
  const memberships: Membership[] = rawMemberships.map((m) => ({
    organizationId: m.organizationId,
    organizationName: m.organizationName,
    timezone: 'UTC',
    technicianId: user.id,
    role: m.role.toLowerCase() as OrganizationRole,
  }));

  const activeOrganizationId =
    memberships.find((m) => m.organizationId === preferredOrgId)
      ?.organizationId ??
    (memberships.length === 1 ? memberships[0]!.organizationId : null);

  return {
    user: {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
    },
    memberships,
    activeOrganizationId,
  };
};

export class HttpAuthService implements AuthService {
  private session: Session | null = null;

  constructor(private readonly client: MobileBackendClient) {}

  async restore(): Promise<Session | null> {
    const { hasTokens, activeOrganizationId } = await this.client.hydrate();
    if (!hasTokens) {
      this.session = null;
      return null;
    }

    try {
      const me = await this.client.getMe();
      this.session = mapSession(me.user, me.memberships, activeOrganizationId);
      if (this.session.activeOrganizationId) {
        await this.client.setOrganizationId(this.session.activeOrganizationId);
      }
      return this.session;
    } catch {
      await this.client.clearTokens();
      this.session = null;
      return null;
    }
  }

  async signUp(input: SignUpInput): Promise<Session> {
    const res = await this.client.register({
      email: input.email.trim(),
      password: input.password,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      organizationName: input.organizationName.trim(),
    });
    this.session = mapSession(
      res.user,
      [
        {
          organizationId: res.organization.id,
          organizationName: res.organization.name,
          organizationSlug: res.organization.slug,
          role: res.role,
        },
      ],
      res.organization.id,
    );
    await this.client.setOrganizationId(res.organization.id);
    return this.session;
  }

  async signIn(email: string, password: string): Promise<Session> {
    const res = await this.client.login(email.trim(), password);
    this.session = mapSession(
      res.user,
      res.memberships,
      res.memberships[0]?.organizationId ?? null,
    );
    if (this.session.activeOrganizationId) {
      await this.client.setOrganizationId(this.session.activeOrganizationId);
    }
    return this.session;
  }

  async selectOrganization(organizationId: string): Promise<Session> {
    if (
      !this.session?.memberships.some(
        (m) => m.organizationId === organizationId,
      )
    ) {
      throw new Error('Workspace membership is unavailable.');
    }
    await this.client.setOrganizationId(organizationId);
    this.session = {
      ...this.session,
      activeOrganizationId: organizationId,
    };
    return this.session;
  }

  async signOut(): Promise<void> {
    await this.client.logout();
    this.session = null;
  }
}
