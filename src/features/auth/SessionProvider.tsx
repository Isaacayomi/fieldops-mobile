import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import type { Session } from './model';
import { activeMembership } from './model';
import { authService, localCommands, mobileSupportService } from '@/services';
import type { SignUpInput } from '@/services/contracts/AuthService';
type SessionContextValue = {
  session: Session | null;
  ready: boolean;
  error: string;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  selectOrganization: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<SessionContextValue | null>(null);
export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    authService
      .restore()
      .then((value) => {
        if (live) {
          setSession(value);
          setReady(true);
        }
      })
      .catch(() => {
        if (live) setError('Unable to restore session. Try again.');
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  return (
    <Context.Provider
      value={{
        session,
        ready,
        error,
        retry: () => {
          setError('');
          setAttempt((n) => n + 1);
        },
        signIn: async (email, password) => {
          setSession(await authService.signIn(email, password));
        },
        signUp: async (input) => {
          setSession(await authService.signUp(input));
        },
        selectOrganization: async (id) => {
          setSession(await authService.selectOrganization(id));
        },
        signOut: async () => {
          await authService.signOut();
          localCommands.clear();
          mobileSupportService.clear();
          setSession(null);
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error('SessionProvider missing');
  return value;
}
export function useWorkspace() {
  const { session } = useSession();
  const member = activeMembership(session);
  if (!member) throw new Error('Active workspace required');
  return member;
}
