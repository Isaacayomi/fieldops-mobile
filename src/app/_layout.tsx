import {
  ScreenAppearanceProvider,
  useScreenAppearance,
} from '@/shared/theme/ScreenAppearance';
import { statusBarStyle } from '@/shared/theme/statusBar';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { SystemStatusBar } from '@/shared/theme/SystemStatusBar';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { fonts } from '@/shared/theme/fonts';
import { FontReadyContext } from '@/shared/theme/FontContext';
import { SessionProvider, useSession } from '@/features/auth/SessionProvider';
import { activeMembership } from '@/features/auth/model';
import { SessionLoadingScreen } from '@/features/auth/SessionLoadingScreen';
import { DemoConnectionProvider } from '@/shared/hooks/DemoConnection';
import { ToastProvider } from '@/shared/ui/ToastProvider';
function SessionRoutes() {
  const { session, ready, error, retry } = useSession();
  const { backgroundColor } = useScreenAppearance();
  if (!ready) return <SessionLoadingScreen error={error} retry={retry} />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        statusBarStyle: statusBarStyle(backgroundColor),
        statusBarHidden: false,
        contentStyle: { backgroundColor },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(session)}>
        <Stack.Screen name="organizations" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(activeMembership(session))}>
        <Stack.Screen name="(workspace)" />
      </Stack.Protected>
    </Stack>
  );
}
function AppRoot() {
  const { backgroundColor } = useScreenAppearance();
  const [loaded] = useFonts(fonts);
  return (
    <SafeAreaProvider
      initialMetrics={initialWindowMetrics}
      style={{ flex: 1, backgroundColor }}
    >
      <FontReadyContext.Provider value={loaded}>
        <SystemStatusBar backgroundColor={backgroundColor} />
        <ToastProvider>
          <SessionProvider>
            <DemoConnectionProvider>
              <SessionRoutes />
            </DemoConnectionProvider>
          </SessionProvider>
        </ToastProvider>
      </FontReadyContext.Provider>
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  return (
    <ScreenAppearanceProvider>
      <AppRoot />
    </ScreenAppearanceProvider>
  );
}
