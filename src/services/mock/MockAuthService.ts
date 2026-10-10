import type { AuthService } from '../contracts/AuthService';
import type { Session } from '../../features/auth/model';
import { demoAccount, demoSession } from './authFixtures';
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export class MockAuthService implements AuthService {
  private session: Session | null = null;
  async restore() {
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
    return copy(this.session);
  }
  async selectOrganization(id: string) {
    if (!this.session?.memberships.some((m) => m.organizationId === id))
      throw new Error('Workspace membership is unavailable.');
    this.session = { ...this.session, activeOrganizationId: id };
    return copy(this.session);
  }
  async signOut() {
    this.session = null;
  }
}
