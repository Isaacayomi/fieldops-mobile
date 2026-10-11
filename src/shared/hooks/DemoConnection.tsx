import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from 'react';
import { Notice } from '../ui/Operational';
import { View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Button } from '../ui/Button';
import { spacing } from '../theme/tokens';
type Mode = 'normal' | 'offline' | 'error';
const Context = createContext<{ mode: Mode; setMode: (mode: Mode) => void }>({
  mode: 'normal',
  setMode: () => {},
});
export function DemoConnectionProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<Mode>('normal');
  return (
    <Context.Provider value={{ mode, setMode }}>{children}</Context.Provider>
  );
}
export function useDemoConnection() {
  return useContext(Context);
}
export function ConnectionBanner() {
  const { mode } = useDemoConnection();
  const pathname = usePathname();
  return mode === 'normal' ? null : (
    <View style={{ gap: spacing.sm }}>
      <Notice>
        {mode === 'offline'
          ? 'Offline preview · showing available session data. Durable offline saving is not connected.'
          : 'Service error preview · requests fail until reset in Offline / sync status.'}
      </Notice>
      {!['/sync-status', '/sign-in', '/organizations', '/'].includes(
        pathname,
      ) && (
        <Button
          label="View offline / sync status"
          variant="secondary"
          onPress={() => router.push('/sync-status')}
        />
      )}
    </View>
  );
}
