import { FocusedScreenAppearance } from '@/shared/theme/ScreenAppearance';
import { type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@/shared/theme/tokens';
type Props = PropsWithChildren<{
  tabScreen?: boolean;
  backgroundColor?: string;
  manageAppearance?: boolean;
}>;
export function ScreenShell({
  children,
  tabScreen = false,
  backgroundColor,
  manageAppearance = true,
}: Props) {
  const insets = useSafeAreaInsets();
  const surface = backgroundColor ?? colors.background;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: surface,
        paddingTop: insets.top + spacing.md,
        paddingLeft: insets.left + spacing.lg,
        paddingRight: insets.right + spacing.lg,
        // The navigator already reserves the tab bar and its bottom safe area.
        paddingBottom: tabScreen ? 0 : insets.bottom,
      }}
    >
      {manageAppearance && (
        <FocusedScreenAppearance backgroundColor={surface} />
      )}
      {children}
    </View>
  );
}
