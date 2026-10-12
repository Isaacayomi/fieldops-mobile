import { useWorkspace } from '@/features/auth/SessionProvider';
import { Stack } from 'expo-router';
import { useScreenAppearance } from '@/shared/theme/ScreenAppearance';
import { statusBarStyle } from '@/shared/theme/statusBar';
export default function WorkspaceLayout() {
  const member = useWorkspace();
  const { backgroundColor } = useScreenAppearance();
  return (
    <Stack
      key={member.organizationId}
      screenOptions={{
        headerShown: false,
        statusBarStyle: statusBarStyle(backgroundColor),
        statusBarHidden: false,
        contentStyle: { backgroundColor },
      }}
    />
  );
}
