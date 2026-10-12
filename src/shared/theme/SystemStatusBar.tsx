import { Platform, StatusBar as NativeStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { statusBarStyle } from './statusBar';

export function SystemStatusBar({
  backgroundColor,
}: {
  backgroundColor: string;
}) {
  const style = statusBarStyle(backgroundColor);
  if (Platform.OS === 'android' && Number(Platform.Version) < 35) {
    // Expo SDK 57's wrapper only forwards icons/visibility. Legacy Android
    // hosts also need content laid out behind a transparent status-bar window.
    // Native edge-to-edge hosts ignore these legacy props automatically.
    return (
      <NativeStatusBar
        barStyle={style === 'dark' ? 'dark-content' : 'light-content'}
        hidden={false}
        translucent
        backgroundColor="transparent"
      />
    );
  }
  return <StatusBar style={style} hidden={false} />;
}
