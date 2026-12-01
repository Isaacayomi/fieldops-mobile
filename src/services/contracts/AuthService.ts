import type { Session } from '../../features/auth/model';
// Future HTTP authentication replaces this entire adapter. No JWTs are mocked.
export interface SignUpInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationName: string;
}

export interface AuthService {
  restore(): Promise<Session | null>;
  signIn(email: string, password: string): Promise<Session>;
  signUp(input: SignUpInput): Promise<Session>;
  selectOrganization(organizationId: string): Promise<Session>;
  signOut(): Promise<void>;
}
