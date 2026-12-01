import type { AuthService, SignUpInput } from '../contracts/AuthService';
import type { Session } from '../../features/auth/model';
import { demoAccount, demoSession } from './authFixtures';
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export class MockAuthService implements AuthService {
  private session: Session | null = null;
  async restore() {
    return copy(this.session);
  }
  async signUp(input: SignUpInput): Promise<Session> {
    const orgId = `org-${Date.now()}`;
    this.session = {
      user: {
        id: `user-${Date.now()}`,
        name: `${input.firstName.trim()} ${input.lastName.trim()}`.trim(),
        email: input.email.trim().toLowerCase(),
      },
      memberships: [
        {
          organizationId: orgId,
          organizationName: input.organizationName.trim(),
          timezone: 'UTC',
          technicianId: `tech-${Date.now()}`,
          role: 'owner',
        },
      ],
      activeOrganizationId: orgId,
    };
    return copy(this.session);
  }

  async signIn(email: string, password: string) {
    if (
      email.trim().toLowerCase() !== demoAccount.email ||
      password !== demoAccount.password
    )
      throw new Error('Email or password does not match the demo account.');
    this.session = copy(demoSession);
    if (this.session.memberships.length === 1)
      this.session.activeOrganizationId =
        this.session.memberships[0]!.organizationId;

    const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4001';
    try {
      await fetch(`${apiUrl}/api/v1/auth/sign-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': this.session.activeOrganizationId || 'org-delta',
          'x-user-id': this.session.user.id,
          'x-user-role': 'technician',
        },
        body: JSON.stringify({
          userId: this.session.user.id,
          organizationId: this.session.activeOrganizationId || 'org-delta',
        }),
      });
    } catch {
      // Allow offline preview or mock-only mode to succeed gracefully
    }

    return copy(this.session);
  }
  async selectOrganization(id: string) {
    if (!this.session?.memberships.some((m) => m.organizationId === id))
      throw new Error('Workspace membership is unavailable.');
    this.session = { ...this.session, activeOrganizationId: id };

    const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4001';
    try {
      await fetch(`${apiUrl}/api/v1/auth/sign-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': id,
          'x-user-id': this.session.user.id,
          'x-user-role': 'technician',
        },
        body: JSON.stringify({
          userId: this.session.user.id,
          organizationId: id,
        }),
      });
    } catch {
      // Allow offline preview
    }

    return copy(this.session);
  }
  async signOut() {
    this.session = null;
  }
}
